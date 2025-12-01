# Guía de Despliegue - CVMaster Pro

Esta guía te ayudará a desplegar CVMaster Pro en diferentes plataformas.

## 📋 Pre-requisitos

1. **Cuenta de Firebase** (gratuita)
2. **Cuenta en la plataforma de hosting** (Firebase Hosting, Netlify o GitHub)

## 🔥 Firebase Hosting (Recomendado)

### Paso 1: Instalar Firebase CLI

```bash
npm install -g firebase-tools
```

### Paso 2: Iniciar Sesión

```bash
firebase login
```

### Paso 3: Inicializar el Proyecto

```bash
firebase init hosting
```

Selecciona:
- **What do you want to use as your public directory?** → `.` (punto)
- **Configure as a single-page app?** → `No`
- **Set up automatic builds and deploys with GitHub?** → `No` (opcional)

### Paso 4: Configurar Firebase

1. Abre `firebase.js`
2. Reemplaza los valores con tu configuración de Firebase
3. Configura las reglas de Firestore y Storage (ver README.md)

### Paso 5: Desplegar

```bash
firebase deploy --only hosting
```

Tu app estará disponible en: `https://tu-proyecto.web.app`

## 🌐 Netlify

### Opción 1: Arrastrar y Soltar

1. Ve a [Netlify](https://www.netlify.com/)
2. Arrastra la carpeta del proyecto a Netlify
3. ¡Listo! Tu app estará desplegada

### Opción 2: GitHub

1. Sube tu proyecto a GitHub
2. En Netlify, haz clic en "New site from Git"
3. Conecta tu repositorio
4. Configuración:
   - **Build command:** (dejar vacío)
   - **Publish directory:** `.`
5. Despliega

### Configuración de Variables

No se requieren variables de entorno para este proyecto.

## 📄 GitHub Pages

### Paso 1: Subir a GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/tu-usuario/tu-repo.git
git push -u origin main
```

### Paso 2: Configurar GitHub Pages

1. Ve a Settings > Pages en tu repositorio
2. Source: `Deploy from a branch`
3. Branch: `main` / `root`
4. Guarda

Tu app estará en: `https://tu-usuario.github.io/tu-repo/`

**Nota:** GitHub Pages no soporta Firebase Hosting directamente. Considera usar Firebase Hosting o Netlify para mejor rendimiento.

## ⚙️ Configuración de Firebase

### 1. Crear Proyecto

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Clic en "Add project"
3. Sigue los pasos del asistente

### 2. Habilitar Authentication

1. En el menú lateral, ve a **Authentication**
2. Clic en **Get started**
3. Habilita **Email/Password**
4. Guarda

### 3. Crear Firestore Database

1. Ve a **Firestore Database**
2. Clic en **Create database**
3. Selecciona **Start in test mode** (luego configura las reglas)
4. Selecciona una ubicación
5. Crea

### 4. Configurar Reglas de Firestore

Ve a **Firestore Database > Rules** y pega:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /cvs/{cvId} {
      allow read, write: if request.auth != null && request.auth.uid == resource.data.userId;
      allow create: if request.auth != null && request.auth.uid == request.resource.data.userId;
    }
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

Clic en **Publish**

### 5. Obtener Configuración

**Nota:** Este proyecto NO requiere Firebase Storage (que necesita plan Pro). Las imágenes se guardan como base64 en Firestore o usando URLs externas.

1. Ve a **Configuración del proyecto** (ícono de engranaje)
2. Scroll hasta "Tus aplicaciones"
3. Si no tienes una app web, clic en **</>** (Add app)
4. Registra la app
5. Copia la configuración
6. Pégala en `firebase.js`

## 🔒 Seguridad

### Reglas de Producción

Para producción, considera reglas más estrictas:

**Firestore:**
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /cvs/{cvId} {
      allow read: if request.auth != null && request.auth.uid == resource.data.userId;
      allow update, delete: if request.auth != null && request.auth.uid == resource.data.userId;
      allow create: if request.auth != null && request.auth.uid == request.resource.data.userId;
    }
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## 🐛 Solución de Problemas

### Error: "Firebase: Error (auth/unauthorized-domain)"

1. Ve a Firebase Console > Authentication > Settings
2. Agrega tu dominio a "Authorized domains"

### Error: "Permission denied" en Firestore

- Verifica que las reglas de Firestore estén correctamente configuradas
- Asegúrate de que el usuario esté autenticado

### Error: "Imagen muy grande"

- Las imágenes base64 tienen un límite de 1MB
- Usa una URL externa para imágenes más grandes
- Considera comprimir la imagen antes de subirla

### El PDF no se genera

- Verifica que html2pdf.js esté cargado correctamente
- Revisa la consola del navegador para errores
- Asegúrate de que no haya elementos con `display: none` que afecten el PDF

## 📊 Monitoreo

### Firebase Analytics (Opcional)

1. Ve a Firebase Console > Analytics
2. Habilita Google Analytics
3. Sigue las instrucciones

### Performance Monitoring (Opcional)

1. Ve a Firebase Console > Performance
2. Habilita Performance Monitoring
3. Agrega el SDK si es necesario

## 🚀 Optimizaciones

### 1. Compresión de Imágenes

Antes de subir imágenes, comprímelas:
- Usa herramientas como [TinyPNG](https://tinypng.com/)
- Tamaño recomendado: < 2MB por imagen

### 2. Lazy Loading

Las imágenes ya están optimizadas en las plantillas.

### 3. Caching

Firebase Hosting y Netlify manejan el caching automáticamente.

## 📝 Checklist de Despliegue

- [ ] Firebase configurado correctamente
- [ ] Reglas de Firestore configuradas
- [ ] Authentication habilitado
- [ ] **Storage NO es necesario** (se usa base64 o URLs)
- [ ] `firebase.js` actualizado con credenciales
- [ ] Proyecto desplegado en hosting
- [ ] Dominio autorizado en Firebase (si aplica)
- [ ] Probado registro/login
- [ ] Probado creación de CV
- [ ] Probado exportación a PDF

## 🎉 ¡Listo!

Tu aplicación CVMaster Pro está desplegada y lista para usar.

Para soporte, consulta el README.md o abre un issue en el repositorio.

