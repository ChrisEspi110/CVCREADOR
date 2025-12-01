// Firebase Configuration
// IMPORTANTE: Reemplaza estos valores con tu configuración de Firebase
const firebaseConfig = {
    apiKey: "AIzaSyACoX9Qh3bt9aNvecm9cmiEfFvypf4MwbA",
    authDomain: "cvfitikey.firebaseapp.com",
    projectId: "cvfitikey",
    storageBucket: "cvfitikey.firebasestorage.app",
    messagingSenderId: "224490840664",
    appId: "1:224490840664:web:db2d004a99f12720bb202d",
    measurementId: "G-TF0M18W6KW"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firebase Services
const auth = firebase.auth();
const db = firebase.firestore();
// Storage no se usa porque requiere plan Pro
// const storage = firebase.storage();

// Auth State Observer
// Variable global para evitar redirecciones múltiples
window.isRedirecting = false;
window.authReady = false;

auth.onAuthStateChanged((user) => {
    // Marcar que Auth está listo
    window.authReady = true;
    
    // Evitar redirecciones si ya hay una en proceso
    if (window.isRedirecting) {
        return;
    }

    if (user) {
        // User is signed in
        console.log('Usuario autenticado:', user.email);
        // NO redirigir automáticamente desde onAuthStateChanged en páginas de auth
        // Las páginas de login/register manejan sus propias redirecciones después de acciones exitosas
        // Solo redirigir si el usuario navega manualmente a login/register estando autenticado
        const currentPath = window.location.pathname;
        if (currentPath.includes('login.html') || currentPath.includes('register.html')) {
            // Solo redirigir si no venimos de una acción de registro/login reciente
            // Esto se controla con una marca de tiempo
            const lastAuthAction = sessionStorage.getItem('lastAuthAction');
            const now = Date.now();
            
            // Si no hay acción reciente (últimos 2 segundos), redirigir
            if (!lastAuthAction || (now - parseInt(lastAuthAction)) > 2000) {
                window.isRedirecting = true;
                window.location.href = 'dashboard.html';
            }
        }
    } else {
        // User is signed out
        console.log('Usuario no autenticado');
        // NO redirigir automáticamente desde aquí en dashboard/editor
        // Dejar que cada página maneje su propia verificación
        // Solo redirigir si estamos en login/register y el usuario está deslogueado
        // (esto no debería pasar normalmente)
    }
});

// Auth Functions
const authFunctions = {
    // Register new user
    async register(email, password, displayName) {
        try {
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            await userCredential.user.updateProfile({ displayName: displayName });
            
            // Create user document in Firestore
            await db.collection('users').doc(userCredential.user.uid).set({
                email: email,
                displayName: displayName,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                cvs: []
            });
            
            return { success: true, user: userCredential.user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    // Login user
    async login(email, password) {
        try {
            const userCredential = await auth.signInWithEmailAndPassword(email, password);
            return { success: true, user: userCredential.user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    // Logout user
    async logout() {
        try {
            await auth.signOut();
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    // Reset password
    async resetPassword(email) {
        try {
            await auth.sendPasswordResetEmail(email);
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    // Get current user
    getCurrentUser() {
        return auth.currentUser;
    }
};

// Firestore Functions
const firestoreFunctions = {
    // Save CV to Firestore
    async saveCV(cvData) {
        try {
            const user = auth.currentUser;
            if (!user) {
                console.error('Usuario no autenticado al intentar guardar CV');
                throw new Error('Usuario no autenticado');
            }

            console.log('Guardando CV para usuario:', user.uid);
            console.log('Datos del CV:', cvData);

            const cvRef = db.collection('cvs').doc();
            const cvId = cvRef.id;

            // Preparar datos del CV sin el id (se usa como documento)
            const { id, ...cvDataWithoutId } = cvData;
            
            const cvToSave = {
                ...cvDataWithoutId,
                userId: user.uid,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };

            console.log('Guardando CV en Firestore con ID:', cvId);
            await cvRef.set(cvToSave);
            console.log('CV guardado exitosamente en Firestore');

            // Verificar si el documento del usuario existe
            const userDocRef = db.collection('users').doc(user.uid);
            const userDoc = await userDocRef.get();

            if (!userDoc.exists) {
                console.log('Documento de usuario no existe, creándolo...');
                // Crear documento del usuario si no existe
                await userDocRef.set({
                    email: user.email || '',
                    displayName: user.displayName || '',
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    cvs: [cvId]
                });
                console.log('Documento de usuario creado');
            } else {
                console.log('Actualizando lista de CVs del usuario...');
                // Actualizar lista de CVs del usuario
                try {
                    await userDocRef.update({
                        cvs: firebase.firestore.FieldValue.arrayUnion(cvId)
                    });
                    console.log('Lista de CVs del usuario actualizada');
                } catch (updateError) {
                    console.error('Error al actualizar lista de CVs:', updateError);
                    // Si falla la actualización, intentar establecer el array completo
                    const userData = userDoc.data();
                    const existingCVs = userData.cvs || [];
                    if (!existingCVs.includes(cvId)) {
                        existingCVs.push(cvId);
                        await userDocRef.set({
                            ...userData,
                            cvs: existingCVs
                        }, { merge: true });
                        console.log('Lista de CVs del usuario establecida manualmente');
                    }
                }
            }

            console.log('CV guardado exitosamente con ID:', cvId);
            return { success: true, cvId: cvId };
        } catch (error) {
            console.error('Error guardando CV:', error);
            console.error('Stack trace:', error.stack);
            return { success: false, error: error.message };
        }
    },

    // Update existing CV
    async updateCV(cvId, cvData) {
        try {
            const user = auth.currentUser;
            if (!user) {
                console.error('Usuario no autenticado al intentar actualizar CV');
                throw new Error('Usuario no autenticado');
            }

            console.log('Actualizando CV:', cvId, 'para usuario:', user.uid);

            // Verificar que el CV existe y pertenece al usuario
            const cvDoc = await db.collection('cvs').doc(cvId).get();
            if (!cvDoc.exists) {
                throw new Error('CV no encontrado');
            }

            const existingCVData = cvDoc.data();
            if (existingCVData.userId !== user.uid) {
                throw new Error('No tienes permiso para actualizar este CV');
            }

            // Preparar datos sin el id, pero preservar userId
            const { id, createdAt, ...dataToUpdate } = cvData;
            
            // Asegurar que userId esté presente
            const updateData = {
                ...dataToUpdate,
                userId: user.uid, // Asegurar que userId esté presente
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };

            await db.collection('cvs').doc(cvId).update(updateData);

            console.log('CV actualizado exitosamente');
            return { success: true };
        } catch (error) {
            console.error('Error actualizando CV:', error);
            console.error('Stack trace:', error.stack);
            return { success: false, error: error.message };
        }
    },

    // Get all CVs for current user
    async getUserCVs() {
        try {
            const user = auth.currentUser;
            if (!user) {
                console.error('Usuario no autenticado al obtener CVs');
                throw new Error('Usuario no autenticado');
            }

            console.log('Obteniendo CVs para usuario:', user.uid);

            // Intentar obtener CVs con orderBy primero
            let cvsSnapshot;
            try {
                cvsSnapshot = await db.collection('cvs')
                    .where('userId', '==', user.uid)
                    .orderBy('updatedAt', 'desc')
                    .get();
                console.log('CVs obtenidos con orderBy:', cvsSnapshot.size);
            } catch (orderByError) {
                console.warn('Error con orderBy, intentando sin orderBy:', orderByError);
                // Si falla por falta de índice, intentar sin orderBy
                cvsSnapshot = await db.collection('cvs')
                    .where('userId', '==', user.uid)
                    .get();
                console.log('CVs obtenidos sin orderBy:', cvsSnapshot.size);
            }

            const cvs = [];
            cvsSnapshot.forEach(doc => {
                const data = doc.data();
                console.log('CV encontrado:', doc.id, 'userId:', data.userId, 'title:', data.title);
                cvs.push({
                    id: doc.id,
                    ...data
                });
            });

            // Ordenar manualmente si no se usó orderBy
            if (cvs.length > 0 && !cvs[0].updatedAt) {
                console.warn('Algunos CVs no tienen updatedAt, ordenando por createdAt');
            }
            
            // Ordenar manualmente por updatedAt (descendente)
            cvs.sort((a, b) => {
                const aDate = a.updatedAt?.toDate ? a.updatedAt.toDate() : (a.updatedAt ? new Date(a.updatedAt) : new Date(0));
                const bDate = b.updatedAt?.toDate ? b.updatedAt.toDate() : (b.updatedAt ? new Date(b.updatedAt) : new Date(0));
                return bDate - aDate;
            });

            console.log(`Total de CVs encontrados: ${cvs.length}`);
            return { success: true, cvs: cvs };
        } catch (error) {
            console.error('Error obteniendo CVs:', error);
            console.error('Stack trace:', error.stack);
            return { success: false, error: error.message, cvs: [] };
        }
    },

    // Get single CV
    async getCV(cvId) {
        try {
            const user = auth.currentUser;
            if (!user) throw new Error('Usuario no autenticado');

            const cvDoc = await db.collection('cvs').doc(cvId).get();
            
            if (!cvDoc.exists) {
                throw new Error('CV no encontrado');
            }

            const cvData = cvDoc.data();
            
            // Verify ownership
            if (cvData.userId !== user.uid) {
                throw new Error('No tienes permiso para acceder a este CV');
            }

            return { success: true, cv: { id: cvDoc.id, ...cvData } };
        } catch (error) {
            console.error('Error obteniendo CV:', error);
            return { success: false, error: error.message };
        }
    },

    // Delete CV
    async deleteCV(cvId) {
        try {
            const user = auth.currentUser;
            if (!user) throw new Error('Usuario no autenticado');

            const cvDoc = await db.collection('cvs').doc(cvId).get();
            const cvData = cvDoc.data();

            // Verify ownership
            if (cvData.userId !== user.uid) {
                throw new Error('No tienes permiso para eliminar este CV');
            }

            await db.collection('cvs').doc(cvId).delete();

            // Update user's CVs list
            await db.collection('users').doc(user.uid).update({
                cvs: firebase.firestore.FieldValue.arrayRemove(cvId)
            });

            return { success: true };
        } catch (error) {
            console.error('Error eliminando CV:', error);
            return { success: false, error: error.message };
        }
    },

    // Duplicate CV
    async duplicateCV(cvId) {
        try {
            const result = await this.getCV(cvId);
            if (!result.success) {
                throw new Error(result.error);
            }

            const originalCV = result.cv;
            const { id, createdAt, updatedAt, ...cvData } = originalCV;

            // Create new CV with duplicated data
            const newCVResult = await this.saveCV({
                ...cvData,
                title: `${cvData.title || 'Mi CV'} (Copia)`
            });

            return newCVResult;
        } catch (error) {
            console.error('Error duplicando CV:', error);
            return { success: false, error: error.message };
        }
    },

    // Fix CVs without userId (migration function)
    async fixCVsWithoutUserId() {
        try {
            const user = auth.currentUser;
            if (!user) throw new Error('Usuario no autenticado');

            console.log('Buscando CVs sin userId para usuario:', user.uid);
            
            // Obtener todos los CVs del usuario (sin filtro de userId primero)
            const allCVsSnapshot = await db.collection('cvs').get();
            let fixedCount = 0;

            const batch = db.batch();
            allCVsSnapshot.forEach(doc => {
                const data = doc.data();
                // Si el CV no tiene userId pero debería ser del usuario actual
                // (esto es para migración de CVs antiguos)
                if (!data.userId) {
                    console.log('CV sin userId encontrado:', doc.id);
                    batch.update(doc.ref, {
                        userId: user.uid,
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                    fixedCount++;
                }
            });

            if (fixedCount > 0) {
                await batch.commit();
                console.log(`Se corrigieron ${fixedCount} CVs sin userId`);
            }

            return { success: true, fixedCount };
        } catch (error) {
            console.error('Error corrigiendo CVs:', error);
            return { success: false, error: error.message };
        }
    }
};

// Storage Functions (Alternative - Base64 and URLs)
// Nota: Firebase Storage requiere plan Pro, así que usamos alternativas gratuitas
const storageFunctions = {
    /**
     * Convierte un archivo a base64
     * @param {File} file - Archivo a convertir
     * @param {number} maxSizeMB - Tamaño máximo en MB (default: 2MB)
     * @returns {Promise<{success: boolean, data?: string, error?: string}>}
     */
    async fileToBase64(file, maxSizeMB = 2) {
        return new Promise((resolve) => {
            // Validar tamaño
            const maxSizeBytes = maxSizeMB * 1024 * 1024;
            if (file.size > maxSizeBytes) {
                resolve({
                    success: false,
                    error: `La imagen es muy grande. Tamaño máximo: ${maxSizeMB}MB`
                });
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                resolve({
                    success: true,
                    data: reader.result
                });
            };
            reader.onerror = () => {
                resolve({
                    success: false,
                    error: 'Error al leer el archivo'
                });
            };
            reader.readAsDataURL(file);
        });
    },

    /**
     * Sube foto de perfil como base64 (guardada en Firestore)
     * @param {File} file - Archivo de imagen
     * @returns {Promise<{success: boolean, url?: string, error?: string}>}
     */
    async uploadProfilePhoto(file) {
        try {
            const user = auth.currentUser;
            if (!user) throw new Error('Usuario no autenticado');

            // Validar tipo de archivo
            if (!file.type.startsWith('image/')) {
                return { success: false, error: 'El archivo debe ser una imagen' };
            }

            // Validar tamaño (máximo 1MB para base64)
            const maxSize = 1024 * 1024; // 1MB
            if (file.size > maxSize) {
                return {
                    success: false,
                    error: 'La imagen es muy grande. Tamaño máximo: 1MB. Considera comprimirla o usar una URL.'
                };
            }

            // Convertir a base64
            const result = await this.fileToBase64(file, 1);
            if (!result.success) {
                return result;
            }

            // Guardar en Firestore como base64
            const photoData = {
                base64: result.data,
                uploadedAt: firebase.firestore.FieldValue.serverTimestamp(),
                size: file.size,
                type: file.type
            };

            await db.collection('users').doc(user.uid).update({
                profilePhoto: photoData
            });

            return { success: true, url: result.data };
        } catch (error) {
            console.error('Error subiendo foto:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * Obtiene la foto de perfil del usuario
     * @returns {Promise<{success: boolean, url?: string}>}
     */
    async getProfilePhoto() {
        try {
            const user = auth.currentUser;
            if (!user) throw new Error('Usuario no autenticado');

            const userDoc = await db.collection('users').doc(user.uid).get();
            if (userDoc.exists && userDoc.data().profilePhoto) {
                return {
                    success: true,
                    url: userDoc.data().profilePhoto.base64
                };
            }

            return { success: false };
        } catch (error) {
            console.error('Error obteniendo foto:', error);
            return { success: false };
        }
    },

    /**
     * Valida si una URL es una imagen válida
     * @param {string} url - URL a validar
     * @returns {Promise<{success: boolean, valid?: boolean, error?: string}>}
     */
    async validateImageUrl(url) {
        return new Promise((resolve) => {
            if (!url || typeof url !== 'string') {
                resolve({ success: false, error: 'URL inválida' });
                return;
            }

            // Verificar si es base64
            if (url.startsWith('data:image/')) {
                resolve({ success: true, valid: true });
                return;
            }

            // Verificar si es URL válida
            try {
                new URL(url);
            } catch (e) {
                resolve({ success: false, error: 'URL inválida' });
                return;
            }

            // Intentar cargar la imagen para validar
            const img = new Image();
            img.onload = () => {
                resolve({ success: true, valid: true });
            };
            img.onerror = () => {
                resolve({ success: true, valid: false, error: 'La URL no es una imagen válida' });
            };
            img.src = url;
        });
    },

    /**
     * Guarda una URL de imagen (para usar imágenes externas)
     * @param {string} imageUrl - URL de la imagen
     * @param {string} cvId - ID del CV (opcional)
     * @returns {Promise<{success: boolean, url?: string, error?: string}>}
     */
    async saveImageUrl(imageUrl, cvId = null) {
        try {
            const validation = await this.validateImageUrl(imageUrl);
            if (!validation.success || !validation.valid) {
                return {
                    success: false,
                    error: validation.error || 'URL de imagen inválida'
                };
            }

            return { success: true, url: imageUrl };
        } catch (error) {
            console.error('Error guardando URL:', error);
            return { success: false, error: error.message };
        }
    }
};

// Export functions for use in other files
window.firebaseFunctions = {
    auth: authFunctions,
    firestore: firestoreFunctions,
    storage: storageFunctions
};

