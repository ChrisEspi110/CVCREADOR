// CV Editor functionality

let currentCVData = {
    id: null,
    template: '1',
    title: 'Mi CV',
    personalInfo: {
        fullName: '',
        professionalTitle: '',
        email: '',
        phone: '',
        location: '',
        nationality: '',
        age: '',
        languageLevel: '',
        photo: '',
        summary: ''
    },
    sections: {
        experience: [],
        education: [],
        skills: [],
        languages: [],
        references: []
    }
};

let isPreviewMode = false;
let autoSaveTimer = null;

// Initialize editor
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Esperar a que Firebase Auth esté completamente inicializado
        const waitForAuth = () => {
            return new Promise((resolve) => {
                if (window.authReady) {
                    resolve();
                    return;
                }
                
                const checkAuth = setInterval(() => {
                    if (window.authReady) {
                        clearInterval(checkAuth);
                        resolve();
                    }
                }, 100);
                
                setTimeout(() => {
                    clearInterval(checkAuth);
                    resolve();
                }, 5000);
            });
        };

        await waitForAuth();

        const user = window.firebaseFunctions.auth.getCurrentUser();
        if (!user) {
            if (!window.isRedirecting) {
                window.isRedirecting = true;
                window.location.href = 'login.html';
            }
            return;
        }

        // Get CV ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        const cvId = urlParams.get('id');
        const isNew = urlParams.get('new') === 'true';

        currentCVData.template = '1';

        if (cvId && !isNew) {
            await loadCV(cvId);
        } else {
            initializeNewCV();
        }

        // Load template
        await loadTemplate('1');
        
        // Initialize with sample data if it's a new CV
        if (!currentCVData.id && isNew) {
            initializeSampleData();
        }

        // Setup event listeners
        setupEventListeners();

        // Setup auto-save
        setupAutoSave();
    } catch (error) {
        console.error('Error en editor:', error);
        if (!window.isRedirecting) {
            window.isRedirecting = true;
            window.location.href = 'login.html';
        }
    }
});

function initializeNewCV() {
    currentCVData = {
        ...currentCVData,
        id: null,
        title: 'Mi CV',
        personalInfo: {
            fullName: '',
            professionalTitle: '',
            email: '',
            phone: '',
            location: '',
            nationality: '',
            age: '',
            languageLevel: '',
            photo: '',
            summary: ''
        },
        sections: {
            experience: [],
            education: [],
            skills: [],
            languages: [],
            references: []
        }
    };

    const titleInput = document.getElementById('cvTitle');
    if (titleInput) {
        titleInput.value = currentCVData.title;
    }
    updatePersonalInfoForm();
}

function initializeSampleData() {
    currentCVData.personalInfo = {
        fullName: 'Angela Andrade',
        professionalTitle: 'Camarera',
        email: 'angela.andrade@gmail.com',
        phone: '631 123 456780',
        location: 'Gran Vía 132, 08015, Madrid, España',
        nationality: 'Española',
        age: '28 años',
        languageLevel: 'B2',
        photo: '',
        summary: 'Con más de 3 años de experiencia en el sector de la hostelería, he perfeccionado mis habilidades como camarera en entornos de ritmo rápido. Mi capacidad para ofrecer un servicio al cliente excepcional y gestionar múltiples tareas bajo presión ha sido clave en mi éxito. Me destaco por mi atención al detalle y mi habilidad para trabajar en equipo, siempre dispuesta a superar las expectativas de los clientes.'
    };
    
    currentCVData.sections.experience = [{
        title: 'Camarera',
        company: 'Restaurante La Terraza',
        location: 'Madrid - España',
        startDate: 'Jan. 2022',
        endDate: 'Actualmente',
        description: '• Tomar pedidos y servir platos con precisión y rapidez\n• Coordinar con cocina para garantizar tiempos de servicio\n• Gestionar secciones de comedor con hasta 15 mesas\n• Asesorar a clientes en maridaje de vinos\n• Resolver quejas y garantizar satisfacción del cliente'
    }];
    
    currentCVData.sections.education = [{
        degree: 'Educación Secundaria Obligatoria (ESO)',
        school: 'IES Mediterráneo',
        location: 'Málaga - España',
        startDate: 'Feb. 2013',
        endDate: 'Nov. 2017'
    }];
    
    currentCVData.sections.skills = [
        { name: 'Atención al cliente', level: 100 },
        { name: 'Trabajo en equipo', level: 100 },
        { name: 'Organización', level: 100 },
        { name: 'Comunicación efectiva', level: 100 },
        { name: 'Rapidez y eficiencia', level: 75 },
        { name: 'Flexibilidad horaria', level: 100 }
    ];
    
    currentCVData.sections.languages = [
        { name: 'Español', level: 'Lengua materna' },
        { name: 'Inglés', level: 'Avanzado' }
    ];
    
    currentCVData.sections.references = [
        {
            name: 'María López',
            position: 'Gerente',
            company: 'Restaurante La Terraza de Madrid',
            email: 'mlopez@laterraza.com',
            phone: '600 987 321'
        },
        {
            name: 'Antonio Ruiz',
            position: 'Jefe de Sala',
            company: 'Hotel Costa Azul',
            email: 'aruiz@hotelcostaazul.com',
            phone: '600 456 789'
        }
    ];
    
    applyDataToTemplate();
    updatePersonalInfoForm();
    updateSectionsList();
}

async function loadCV(cvId) {
    try {
        utils.showLoading(document.body);
        const result = await window.firebaseFunctions.firestore.getCV(cvId);
        utils.hideLoading(document.body);

        if (result.success) {
            currentCVData = {
                id: result.cv.id,
                template: result.cv.template || '1',
                title: result.cv.title || 'Mi CV',
                personalInfo: result.cv.personalInfo || {},
                sections: result.cv.sections || {}
            };

            document.getElementById('cvTitle').value = currentCVData.title;
            updatePersonalInfoForm();
            updateSectionsList();
        } else {
            utils.showNotification('Error al cargar el CV', 'error');
            window.location.href = 'dashboard.html';
        }
    } catch (error) {
        utils.hideLoading(document.body);
        utils.showNotification('Error al cargar el CV', 'error');
        console.error(error);
    }
}

async function loadTemplate(templateId) {
    try {
        const response = await fetch(`templates/template${templateId}.html`);
        if (!response.ok) throw new Error('Template not found');
        
        const html = await response.text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        // Get styles from template
        const styles = doc.querySelectorAll('style');
        const templateContent = doc.body.querySelector('.cv-container')?.outerHTML || doc.body.innerHTML;

        const cvPreview = document.getElementById('cvPreview');
        if (!cvPreview) {
            console.error('cvPreview element not found');
            return;
        }
        
        // Inject styles if not already present
        const styleId = 'template-styles';
        let styleElement = document.getElementById(styleId);
        if (!styleElement) {
            styleElement = document.createElement('style');
            styleElement.id = styleId;
            styles.forEach(style => {
                styleElement.textContent += style.textContent;
            });
            document.head.appendChild(styleElement);
        }
        
        cvPreview.innerHTML = templateContent;

        // Wait a bit for styles to apply
        setTimeout(() => {
            applyDataToTemplate();
            makeEditable();
        }, 100);
    } catch (error) {
        console.error('Error loading template:', error);
        utils.showNotification('Error al cargar la plantilla: ' + error.message, 'error');
    }
}

function applyDataToTemplate() {
    const cvPreview = document.getElementById('cvPreview');
    if (!cvPreview) return;

    // Apply personal info
    if (currentCVData.personalInfo.fullName) {
        setElementContent('.cv-name', currentCVData.personalInfo.fullName);
    }
    if (currentCVData.personalInfo.professionalTitle) {
        setElementContent('.cv-profession', currentCVData.personalInfo.professionalTitle);
    }
    if (currentCVData.personalInfo.email) {
        setElementContent('.cv-email', currentCVData.personalInfo.email);
    }
    if (currentCVData.personalInfo.phone) {
        setElementContent('.cv-phone', currentCVData.personalInfo.phone);
    }
    if (currentCVData.personalInfo.location) {
        setElementContent('.cv-location', currentCVData.personalInfo.location);
    }
    if (currentCVData.personalInfo.nationality) {
        setElementContent('.cv-nationality', currentCVData.personalInfo.nationality);
    }
    if (currentCVData.personalInfo.age) {
        setElementContent('.cv-age', currentCVData.personalInfo.age);
    }
    if (currentCVData.personalInfo.languageLevel) {
        setElementContent('.cv-language-level', currentCVData.personalInfo.languageLevel);
    }
    if (currentCVData.personalInfo.summary) {
        setElementContent('.cv-summary', currentCVData.personalInfo.summary);
    }
    if (currentCVData.personalInfo.photo) {
        const photoImg = cvPreview.querySelector('#profilePhoto');
        if (photoImg) {
            photoImg.src = currentCVData.personalInfo.photo;
            photoImg.style.display = 'block';
            const placeholder = photoImg.nextElementSibling;
            if (placeholder) placeholder.style.display = 'none';
        }
    }

    // Apply sections
    renderSections();
}

function setElementContent(selector, content) {
    const element = document.querySelector(selector);
    if (element) {
        element.textContent = content;
    }
}

function renderSections() {
    const cvPreview = document.getElementById('cvPreview');
    
    renderExperienceSection(cvPreview);
    renderEducationSection(cvPreview);
    renderSkillsSection(cvPreview);
    renderLanguagesSection(cvPreview);
    renderReferencesSection(cvPreview);
}

function renderExperienceSection(container) {
    const section = container.querySelector('.experience-items');
    if (!section) return;

    const items = currentCVData.sections.experience || [];
    if (items.length === 0) {
        section.innerHTML = '';
        return;
    }
    
    section.innerHTML = items.map((item, index) => `
        <div class="cv-experience-item" data-index="${index}">
            <div class="item-actions">
                <button class="btn-delete-item" onclick="deleteSectionItem('experience', ${index})" title="Eliminar">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
            <div class="cv-exp-title" data-editable data-field="experience.${index}.title">${escapeHtml(item.title || 'Título del puesto')}</div>
            <div class="cv-exp-company" data-editable data-field="experience.${index}.company">${escapeHtml(item.company || 'Nombre de la empresa')}</div>
            <div class="cv-exp-location" data-editable data-field="experience.${index}.location">${escapeHtml(item.location || 'Ubicación')}</div>
            <div class="cv-exp-period" data-editable data-field="experience.${index}.period">${escapeHtml(item.startDate || 'Fecha inicio')} - ${escapeHtml(item.endDate || 'Fecha fin')}</div>
            <div class="cv-exp-description" data-editable data-field="experience.${index}.description">${escapeHtml(item.description || 'Descripción de responsabilidades y logros')}</div>
        </div>
    `).join('');
    
    makeSectionItemsEditable('experience');
}

function renderEducationSection(container) {
    const section = container.querySelector('.education-items');
    if (!section) return;

    const items = currentCVData.sections.education || [];
    if (items.length === 0) {
        section.innerHTML = '';
        return;
    }
    
    section.innerHTML = items.map((item, index) => `
        <div class="cv-education-item" data-index="${index}">
            <div class="item-actions">
                <button class="btn-delete-item" onclick="deleteSectionItem('education', ${index})" title="Eliminar">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
            <div class="cv-edu-degree" data-editable data-field="education.${index}.degree">${escapeHtml(item.degree || 'Título o grado')}</div>
            <div class="cv-edu-school" data-editable data-field="education.${index}.school">${escapeHtml(item.school || 'Nombre de la institución')}</div>
            <div class="cv-edu-period" data-editable data-field="education.${index}.period">${escapeHtml(item.startDate || 'Fecha inicio')} - ${escapeHtml(item.endDate || 'Fecha fin')}</div>
        </div>
    `).join('');
    
    makeSectionItemsEditable('education');
}

function renderSkillsSection(container) {
    const section = container.querySelector('.cv-skills-list');
    if (!section) return;

    const skills = currentCVData.sections.skills || [];
    if (skills.length === 0) {
        section.innerHTML = '';
        return;
    }
    
    section.innerHTML = skills.map((skill, index) => {
        const level = skill.level || 0;
        const levelPercent = typeof level === 'number' ? level : parseInt(level) || 0;
        
        return `
            <div class="cv-skill-item" data-index="${index}">
                <div class="item-actions">
                    <button class="btn-edit-skill" onclick="editSkillLevel(${index})" title="Editar nivel">
                        <i class="fas fa-sliders-h"></i>
                    </button>
                    <button class="btn-delete-item" onclick="deleteSectionItem('skills', ${index})" title="Eliminar">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
                <div class="cv-skill-name" data-editable data-field="skills.${index}.name">${escapeHtml(skill.name || 'Nueva habilidad')}</div>
                <div class="cv-skill-bar" onclick="editSkillLevel(${index})" title="Clic para editar nivel">
                    <div class="cv-skill-fill" style="width: ${levelPercent}%;" data-skill-level="${levelPercent}"></div>
                </div>
                <div class="cv-skill-level-display">${levelPercent}%</div>
            </div>
        `;
    }).join('');
    
    makeSectionItemsEditable('skills');
}

function renderLanguagesSection(container) {
    const section = container.querySelector('.cv-languages-list');
    if (!section) return;

    const items = currentCVData.sections.languages || [];
    if (items.length === 0) {
        section.innerHTML = '';
        return;
    }
    
    section.innerHTML = items.map((item, index) => `
        <div class="cv-language-item" data-index="${index}">
            <div class="item-actions">
                <button class="btn-delete-item" onclick="deleteSectionItem('languages', ${index})" title="Eliminar">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
            <span class="cv-language-name" data-editable data-field="languages.${index}.name">${escapeHtml(item.name || 'Idioma')}</span>
            <span> | </span>
            <span data-editable data-field="languages.${index}.level">${escapeHtml(item.level || 'Nivel')}</span>
        </div>
    `).join('');
    
    makeSectionItemsEditable('languages');
}

function renderReferencesSection(container) {
    const section = container.querySelector('.references-list');
    if (!section) return;

    const items = currentCVData.sections.references || [];
    if (items.length === 0) {
        section.innerHTML = '';
        return;
    }
    
    section.innerHTML = items.map((item, index) => `
        <div class="cv-reference-item" data-index="${index}">
            <div class="item-actions">
                <button class="btn-delete-item" onclick="deleteSectionItem('references', ${index})" title="Eliminar">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
            <div class="cv-ref-name" data-editable data-field="references.${index}.name">${escapeHtml(item.name || 'Nombre')}</div>
            <div class="cv-ref-position" data-editable data-field="references.${index}.position">${escapeHtml(item.position || 'Cargo')}</div>
            <div class="cv-ref-company" data-editable data-field="references.${index}.company">${escapeHtml(item.company || 'Empresa')}</div>
            <div class="cv-ref-contact" data-editable data-field="references.${index}.contact">${escapeHtml(item.email || '')}${item.email && item.phone ? ' | ' : ''}${escapeHtml(item.phone || '')}</div>
        </div>
    `).join('');
    
    makeSectionItemsEditable('references');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function makeEditable() {
    const cvPreview = document.getElementById('cvPreview');
    if (!cvPreview) return;
    
    const editableElements = cvPreview.querySelectorAll('[data-editable]');
    
    editableElements.forEach(element => {
        element.contentEditable = true;
        element.addEventListener('blur', () => {
            updateDataFromElement(element);
            triggerAutoSave();
        });
        
        element.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && (element.tagName === 'SPAN' || element.tagName === 'H1' || element.tagName === 'H2')) {
                e.preventDefault();
                element.blur();
            }
        });
    });
}

function makeSectionItemsEditable(sectionType) {
    const cvPreview = document.getElementById('cvPreview');
    if (!cvPreview) return;
    
    if (sectionType === 'experience') {
        cvPreview.querySelectorAll('.cv-experience-item').forEach((item, index) => {
            const titleEl = item.querySelector('.cv-exp-title');
            const companyEl = item.querySelector('.cv-exp-company');
            const locationEl = item.querySelector('.cv-exp-location');
            const periodEl = item.querySelector('.cv-exp-period');
            const descEl = item.querySelector('.cv-exp-description');
            
            [titleEl, companyEl, locationEl, periodEl, descEl].forEach(el => {
                if (el) {
                    el.contentEditable = true;
                    el.addEventListener('blur', () => {
                        if (!currentCVData.sections.experience[index]) return;
                        const field = el.getAttribute('data-field').split('.').pop();
                        if (field === 'period') {
                            const parts = el.textContent.trim().split(' - ');
                            currentCVData.sections.experience[index].startDate = parts[0] || '';
                            currentCVData.sections.experience[index].endDate = parts[1] || '';
                        } else {
                            currentCVData.sections.experience[index][field] = el.textContent.trim();
                        }
                        triggerAutoSave();
                    });
                }
            });
        });
    } else if (sectionType === 'education') {
        cvPreview.querySelectorAll('.cv-education-item').forEach((item, index) => {
            const degreeEl = item.querySelector('.cv-edu-degree');
            const schoolEl = item.querySelector('.cv-edu-school');
            const periodEl = item.querySelector('.cv-edu-period');
            
            [degreeEl, schoolEl, periodEl].forEach(el => {
                if (el) {
                    el.contentEditable = true;
                    el.addEventListener('blur', () => {
                        if (!currentCVData.sections.education[index]) return;
                        const field = el.getAttribute('data-field').split('.').pop();
                        if (field === 'period') {
                            const parts = el.textContent.trim().split(' - ');
                            currentCVData.sections.education[index].startDate = parts[0] || '';
                            currentCVData.sections.education[index].endDate = parts[1] || '';
                        } else {
                            currentCVData.sections.education[index][field] = el.textContent.trim();
                        }
                        triggerAutoSave();
                    });
                }
            });
        });
    } else if (sectionType === 'skills') {
        cvPreview.querySelectorAll('.cv-skill-item').forEach((item, index) => {
            const nameEl = item.querySelector('.cv-skill-name');
            
            if (nameEl) {
                nameEl.contentEditable = true;
                nameEl.addEventListener('blur', () => {
                    if (!currentCVData.sections.skills[index]) return;
                    currentCVData.sections.skills[index].name = nameEl.textContent.trim();
                    triggerAutoSave();
                });
            }
        });
    } else if (sectionType === 'languages') {
        cvPreview.querySelectorAll('.cv-language-item').forEach((item, index) => {
            const nameEl = item.querySelector('.cv-language-name');
            const levelEl = item.querySelector('span[data-field*="level"]');
            
            if (nameEl) {
                nameEl.contentEditable = true;
                nameEl.addEventListener('blur', () => {
                    if (!currentCVData.sections.languages[index]) return;
                    currentCVData.sections.languages[index].name = nameEl.textContent.trim();
                    triggerAutoSave();
                });
            }
            if (levelEl) {
                levelEl.contentEditable = true;
                levelEl.addEventListener('blur', () => {
                    if (!currentCVData.sections.languages[index]) return;
                    currentCVData.sections.languages[index].level = levelEl.textContent.trim();
                    triggerAutoSave();
                });
            }
        });
    } else if (sectionType === 'references') {
        cvPreview.querySelectorAll('.cv-reference-item').forEach((item, index) => {
            const nameEl = item.querySelector('.cv-ref-name');
            const positionEl = item.querySelector('.cv-ref-position');
            const companyEl = item.querySelector('.cv-ref-company');
            const contactEl = item.querySelector('.cv-ref-contact');
            
            [nameEl, positionEl, companyEl, contactEl].forEach(el => {
                if (el) {
                    el.contentEditable = true;
                    el.addEventListener('blur', () => {
                        if (!currentCVData.sections.references[index]) return;
                        const field = el.getAttribute('data-field').split('.').pop();
                        if (field === 'contact') {
                            const parts = el.textContent.trim().split(' | ');
                            currentCVData.sections.references[index].email = parts[0] || '';
                            currentCVData.sections.references[index].phone = parts[1] || '';
                        } else {
                            currentCVData.sections.references[index][field] = el.textContent.trim();
                        }
                        triggerAutoSave();
                    });
                }
            });
        });
    }
}

function updateDataFromElement(element) {
    const dataField = element.getAttribute('data-field');
    
    if (dataField) {
        const parts = dataField.split('.');
        if (parts.length >= 3) {
            const section = parts[0];
            const index = parseInt(parts[1]);
            const field = parts[2];
            
            if (currentCVData.sections[section] && currentCVData.sections[section][index]) {
                currentCVData.sections[section][index][field] = element.textContent.trim();
            }
            return;
        } else if (parts.length === 2 && parts[0] === 'personalInfo') {
            const field = parts[1];
            currentCVData.personalInfo[field] = element.textContent.trim();
            return;
        }
    }
}

function setupEventListeners() {
    // Title input
    document.getElementById('cvTitle').addEventListener('input', (e) => {
        currentCVData.title = e.target.value;
        triggerAutoSave();
    });

    // Personal info button
    document.getElementById('editPersonalInfoBtn').addEventListener('click', () => {
        document.getElementById('personalInfoModal').style.display = 'flex';
    });

    // Close modals
    document.getElementById('closePersonalInfoModal').addEventListener('click', () => {
        document.getElementById('personalInfoModal').style.display = 'none';
    });

    document.getElementById('cancelPersonalInfoBtn').addEventListener('click', () => {
        document.getElementById('personalInfoModal').style.display = 'none';
    });

    // Personal info form
    document.getElementById('personalInfoForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await savePersonalInfo();
        document.getElementById('personalInfoModal').style.display = 'none';
    });

    // Photo upload
    document.getElementById('uploadPhotoBtn').addEventListener('click', () => {
        document.getElementById('profilePhoto').click();
    });

    document.getElementById('useUrlBtn').addEventListener('click', () => {
        const urlInput = document.getElementById('photoUrlInput');
        urlInput.style.display = urlInput.style.display === 'none' ? 'block' : 'none';
        if (urlInput.style.display === 'block') {
            urlInput.focus();
        }
    });

    document.getElementById('photoUrlInput').addEventListener('blur', async (e) => {
        const url = e.target.value.trim();
        if (url) {
            await uploadProfilePhotoFromUrl(url);
        }
    });

    document.getElementById('profilePhoto').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
            await uploadProfilePhoto(file);
        }
    });

    // Add section button
    document.getElementById('addSectionBtn').addEventListener('click', () => {
        document.getElementById('addSectionModal').style.display = 'flex';
    });

    document.getElementById('closeAddSectionModal').addEventListener('click', () => {
        document.getElementById('addSectionModal').style.display = 'none';
    });

    // Section type selection
    document.querySelectorAll('.section-type').forEach(type => {
        type.addEventListener('click', () => {
            const sectionType = type.dataset.type;
            addSection(sectionType);
            document.getElementById('addSectionModal').style.display = 'none';
        });
    });

    // Save button
    document.getElementById('saveBtn').addEventListener('click', async () => {
        await saveCV();
    });

    // Export PDF button
    document.getElementById('exportPdfBtn').addEventListener('click', async () => {
        const cvPreview = document.getElementById('cvPreview');
        const filename = pdfExport.getFilename(currentCVData.title);
        await pdfExport.exportToPDF(cvPreview, filename);
    });

    // Preview button
    document.getElementById('previewBtn').addEventListener('click', () => {
        togglePreviewMode();
    });

    // Clear all button
    const clearAllBtn = document.getElementById('clearAllBtn');
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', () => {
            if (confirm('¿Estás seguro de que quieres limpiar todo el CV? Esta acción no se puede deshacer.')) {
                currentCVData.personalInfo = {
                    fullName: '',
                    professionalTitle: '',
                    email: '',
                    phone: '',
                    location: '',
                    nationality: '',
                    age: '',
                    languageLevel: '',
                    photo: '',
                    summary: ''
                };
                currentCVData.sections = {
                    experience: [],
                    education: [],
                    skills: [],
                    languages: [],
                    references: []
                };
                applyDataToTemplate();
                updatePersonalInfoForm();
                updateSectionsList();
                triggerAutoSave();
                utils.showNotification('CV limpiado', 'success');
            }
        });
    }

    // Duplicate CV button
    const duplicateCVBtn = document.getElementById('duplicateCVBtn');
    if (duplicateCVBtn) {
        duplicateCVBtn.addEventListener('click', async () => {
            try {
                const duplicatedData = JSON.parse(JSON.stringify(currentCVData));
                duplicatedData.id = null;
                duplicatedData.title = currentCVData.title + ' (Copia)';
                
                const result = await window.firebaseFunctions.firestore.saveCV(duplicatedData);
                if (result.success) {
                    utils.showNotification('CV duplicado exitosamente', 'success');
                    setTimeout(() => {
                        window.location.href = `editor.html?id=${result.cvId}`;
                    }, 1000);
                } else {
                    utils.showNotification('Error al duplicar el CV', 'error');
                }
            } catch (error) {
                utils.showNotification('Error al duplicar el CV', 'error');
                console.error(error);
            }
        });
    }
}

async function savePersonalInfo() {
    currentCVData.personalInfo = {
        fullName: document.getElementById('fullName')?.value || '',
        professionalTitle: document.getElementById('professionalTitle')?.value || '',
        email: document.getElementById('email')?.value || '',
        phone: document.getElementById('phone')?.value || '',
        location: document.getElementById('location')?.value || '',
        nationality: document.getElementById('nationality')?.value || '',
        age: document.getElementById('age')?.value || '',
        languageLevel: document.getElementById('languageLevel')?.value || '',
        summary: document.getElementById('summary')?.value || '',
        photo: currentCVData.personalInfo.photo || ''
    };

    applyDataToTemplate();
    triggerAutoSave();
    utils.showNotification('Información personal guardada', 'success');
}

function updatePersonalInfoForm() {
    const info = currentCVData.personalInfo;
    
    if (document.getElementById('fullName')) document.getElementById('fullName').value = info.fullName || '';
    if (document.getElementById('professionalTitle')) document.getElementById('professionalTitle').value = info.professionalTitle || '';
    if (document.getElementById('email')) document.getElementById('email').value = info.email || '';
    if (document.getElementById('phone')) document.getElementById('phone').value = info.phone || '';
    if (document.getElementById('location')) document.getElementById('location').value = info.location || '';
    if (document.getElementById('nationality')) document.getElementById('nationality').value = info.nationality || '';
    if (document.getElementById('age')) document.getElementById('age').value = info.age || '';
    if (document.getElementById('languageLevel')) document.getElementById('languageLevel').value = info.languageLevel || '';
    if (document.getElementById('summary')) document.getElementById('summary').value = info.summary || '';

    if (info.photo) {
        const preview = document.getElementById('profilePhotoPreview');
        if (preview) {
            preview.src = info.photo;
            preview.style.display = 'block';
        }
    }
}

async function uploadProfilePhoto(file) {
    try {
        utils.showNotification('Subiendo foto...', 'info');
        const result = await window.firebaseFunctions.storage.uploadProfilePhoto(file);
        
        if (result.success) {
            currentCVData.personalInfo.photo = result.url;
            const preview = document.getElementById('profilePhotoPreview');
            if (preview) {
                preview.src = result.url;
                preview.style.display = 'block';
            }
            applyDataToTemplate();
            triggerAutoSave();
            utils.showNotification('Foto subida exitosamente', 'success');
        } else {
            utils.showNotification(result.error || 'Error al subir la foto', 'error');
        }
    } catch (error) {
        utils.showNotification('Error al subir la foto', 'error');
        console.error(error);
    }
}

async function uploadProfilePhotoFromUrl(url) {
    try {
        if (!url || !url.trim()) {
            return;
        }

        utils.showNotification('Validando URL de imagen...', 'info');
        const result = await window.firebaseFunctions.storage.saveImageUrl(url);
        
        if (result.success) {
            currentCVData.personalInfo.photo = result.url;
            const preview = document.getElementById('profilePhotoPreview');
            if (preview) {
                preview.src = result.url;
                preview.style.display = 'block';
            }
            applyDataToTemplate();
            triggerAutoSave();
            utils.showNotification('URL de imagen guardada exitosamente', 'success');
            document.getElementById('photoUrlInput').value = '';
            document.getElementById('photoUrlInput').style.display = 'none';
        } else {
            utils.showNotification(result.error || 'URL de imagen inválida', 'error');
        }
    } catch (error) {
        utils.showNotification('Error al guardar la URL', 'error');
        console.error(error);
    }
}

function addSection(type) {
    if (!currentCVData.sections[type]) {
        currentCVData.sections[type] = [];
    }

    const newItem = getEmptySectionItem(type);
    currentCVData.sections[type].push(newItem);

    renderSections();
    updateSectionsList();
    triggerAutoSave();
    utils.showNotification('Sección agregada. Edita el contenido desde el CV.', 'success');
    
    setTimeout(() => {
        const section = document.querySelector(`.cv-${type === 'experience' ? 'experience' : type === 'education' ? 'education' : type}`);
        if (section) {
            section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        // Highlight the new item
        const newItemElement = document.querySelector(`[data-index="${currentCVData.sections[type].length - 1}"]`);
        if (newItemElement) {
            newItemElement.style.animation = 'pulse 1s ease-in-out';
            setTimeout(() => {
                newItemElement.style.animation = '';
            }, 1000);
        }
    }, 100);
}

function getEmptySectionItem(type) {
    const templates = {
        experience: { 
            title: 'Nuevo Puesto de Trabajo', 
            company: 'Nombre de la Empresa', 
            location: 'Ubicación',
            startDate: 'Ene. 2020', 
            endDate: 'Presente', 
            description: 'Descripción de tus responsabilidades y logros.' 
        },
        education: { 
            degree: 'Título o Certificación', 
            school: 'Nombre de la Institución', 
            location: 'Ubicación',
            startDate: '2016', 
            endDate: '2020' 
        },
        skills: { name: 'Nueva Habilidad', level: 75 },
        languages: { name: 'Idioma', level: 'Nivel' },
        references: { 
            name: 'Nombre Completo', 
            position: 'Cargo', 
            company: 'Empresa',
            email: 'email@ejemplo.com',
            phone: '600 000 000'
        }
    };
    return templates[type] || {};
}

function updateSectionsList() {
    const sectionsList = document.getElementById('sectionsList');
    sectionsList.innerHTML = '';

    Object.keys(currentCVData.sections).forEach(sectionType => {
        const items = currentCVData.sections[sectionType];
        if (items && items.length > 0) {
            const sectionName = getSectionName(sectionType);
            const sectionItem = document.createElement('div');
            sectionItem.className = 'section-list-item';
            sectionItem.innerHTML = `
                <span><i class="fas fa-${getSectionIcon(sectionType)}"></i> ${sectionName}</span>
                <span class="section-count">${items.length}</span>
            `;
            sectionsList.appendChild(sectionItem);
        }
    });
}

function getSectionName(type) {
    const names = {
        experience: 'Experiencia',
        education: 'Educación',
        skills: 'Habilidades',
        languages: 'Idiomas',
        references: 'Referencias'
    };
    return names[type] || type;
}

function getSectionIcon(type) {
    const icons = {
        experience: 'briefcase',
        education: 'graduation-cap',
        skills: 'star',
        languages: 'language',
        references: 'user-friends'
    };
    return icons[type] || 'circle';
}

function setupAutoSave() {
    setInterval(() => {
        if (currentCVData.id) {
            saveCVData();
        }
    }, 30000);
}

function triggerAutoSave() {
    clearTimeout(autoSaveTimer);
    showAutoSaveIndicator();
    autoSaveTimer = setTimeout(() => {
        if (currentCVData.id) {
            saveCVData();
        }
    }, 2000);
}

function showAutoSaveIndicator() {
    let indicator = document.getElementById('autoSaveIndicator');
    if (!indicator) {
        indicator = document.createElement('div');
        indicator.id = 'autoSaveIndicator';
        indicator.className = 'auto-save-indicator';
        indicator.innerHTML = '<i class="fas fa-save"></i> Guardando...';
        document.body.appendChild(indicator);
    }
    
    indicator.classList.add('show');
    setTimeout(() => {
        indicator.classList.remove('show');
    }, 2000);
}

async function saveCVData() {
    if (!currentCVData.id) return;

    try {
        await window.firebaseFunctions.firestore.updateCV(currentCVData.id, currentCVData);
    } catch (error) {
        console.error('Auto-save error:', error);
    }
}

async function saveCV() {
    try {
        console.log('Iniciando guardado de CV...');
        console.log('Datos actuales:', currentCVData);
        
        // Verificar que el usuario esté autenticado
        const user = window.firebaseFunctions.auth.getCurrentUser();
        if (!user) {
            utils.showNotification('Debes estar autenticado para guardar el CV', 'error');
            window.location.href = 'login.html';
            return;
        }

        utils.showLoading(document.body);
        
        if (currentCVData.id) {
            console.log('Actualizando CV existente con ID:', currentCVData.id);
            const result = await window.firebaseFunctions.firestore.updateCV(currentCVData.id, currentCVData);
            if (result.success) {
                console.log('CV actualizado exitosamente');
                utils.showNotification('CV guardado exitosamente', 'success');
            } else {
                console.error('Error al actualizar CV:', result.error);
                utils.showNotification(`Error al guardar el CV: ${result.error}`, 'error');
            }
        } else {
            console.log('Guardando nuevo CV...');
            const result = await window.firebaseFunctions.firestore.saveCV(currentCVData);
            if (result.success) {
                console.log('CV guardado exitosamente con ID:', result.cvId);
                currentCVData.id = result.cvId;
                utils.showNotification('CV guardado exitosamente', 'success');
                const newUrl = `${window.location.pathname}?id=${result.cvId}`;
                window.history.pushState({}, '', newUrl);
            } else {
                console.error('Error al guardar CV:', result.error);
                utils.showNotification(`Error al guardar el CV: ${result.error}`, 'error');
            }
        }
        
        utils.hideLoading(document.body);
    } catch (error) {
        utils.hideLoading(document.body);
        console.error('Error en saveCV:', error);
        console.error('Stack trace:', error.stack);
        utils.showNotification(`Error al guardar el CV: ${error.message}`, 'error');
    }
}

function togglePreviewMode() {
    isPreviewMode = !isPreviewMode;
    const sidebar = document.querySelector('.editor-sidebar');
    const previewBtn = document.getElementById('previewBtn');
    
    if (isPreviewMode) {
        sidebar.style.display = 'none';
        previewBtn.innerHTML = '<i class="fas fa-edit"></i> Editar';
        document.querySelector('.editor-canvas').style.width = '100%';
    } else {
        sidebar.style.display = 'block';
        previewBtn.innerHTML = '<i class="fas fa-eye"></i> Vista Previa';
        document.querySelector('.editor-canvas').style.width = '';
    }
}

// Delete section item
function deleteSectionItem(sectionType, index) {
    if (!confirm('¿Estás seguro de que quieres eliminar este elemento?')) {
        return;
    }
    
    if (currentCVData.sections[sectionType] && currentCVData.sections[sectionType][index]) {
        currentCVData.sections[sectionType].splice(index, 1);
        renderSections();
        updateSectionsList();
        triggerAutoSave();
        utils.showNotification('Elemento eliminado', 'success');
    }
}

// Edit skill level
function editSkillLevel(index) {
    const skill = currentCVData.sections.skills[index];
    if (!skill) return;
    
    const currentLevel = skill.level || 0;
    
    // Create a better UI for editing skill level
    const skillItem = document.querySelector(`.cv-skill-item[data-index="${index}"]`);
    if (!skillItem) {
        // Fallback to prompt
        const newLevel = prompt(`Editar nivel de habilidad (0-100):`, currentLevel);
        if (newLevel !== null) {
            const level = parseInt(newLevel);
            if (!isNaN(level) && level >= 0 && level <= 100) {
                currentCVData.sections.skills[index].level = level;
                renderSections();
                triggerAutoSave();
                utils.showNotification('Nivel de habilidad actualizado', 'success');
            } else {
                utils.showNotification('El nivel debe ser un número entre 0 y 100', 'error');
            }
        }
        return;
    }
    
    // Create modal-like input
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 400px;">
            <div class="modal-header">
                <h2>Editar Nivel de Habilidad</h2>
                <button class="modal-close" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label class="form-label">Nivel (0-100)</label>
                    <input type="range" id="skillLevelRange" min="0" max="100" value="${currentLevel}" 
                           style="width: 100%; margin: 10px 0;">
                    <div style="text-align: center; font-size: 24px; font-weight: bold; color: #20b2aa;">
                        <span id="skillLevelValue">${currentLevel}</span>%
                    </div>
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancelar</button>
                    <button type="button" class="btn btn-primary" onclick="saveSkillLevel(${index})">Guardar</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    
    const rangeInput = document.getElementById('skillLevelRange');
    const valueDisplay = document.getElementById('skillLevelValue');
    
    rangeInput.addEventListener('input', (e) => {
        valueDisplay.textContent = e.target.value;
    });
    
    // Close on background click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

function saveSkillLevel(index) {
    const rangeInput = document.getElementById('skillLevelRange');
    const level = parseInt(rangeInput.value);
    
    if (!isNaN(level) && level >= 0 && level <= 100) {
        currentCVData.sections.skills[index].level = level;
        renderSections();
        triggerAutoSave();
        utils.showNotification('Nivel de habilidad actualizado', 'success');
        document.querySelector('.modal').remove();
    }
}

window.saveSkillLevel = saveSkillLevel;

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + S to save
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            saveCV();
        }
        // Ctrl/Cmd + P to export PDF
        if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
            e.preventDefault();
            document.getElementById('exportPdfBtn').click();
        }
        // Escape to close modals
        if (e.key === 'Escape') {
            const modals = document.querySelectorAll('.modal');
            modals.forEach(modal => {
                if (modal.style.display === 'flex') {
                    modal.style.display = 'none';
                }
            });
        }
    });

    // Make functions global
window.deleteSectionItem = deleteSectionItem;
window.editSkillLevel = editSkillLevel;

