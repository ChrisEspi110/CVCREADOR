# CVMaster Pro - Creador de CVs Profesional

Una aplicación web moderna y gratuita para crear currículums vitae profesionales con edición en tiempo real, múltiples plantillas y exportación a PDF.

## 🚀 Características

- ✅ **Autenticación completa** con Firebase Auth
- ✅ **Guardado en la nube** con Firebase Firestore
- ✅ **Almacenamiento de imágenes** con Firebase Storage
- ✅ **3 plantillas profesionales** (Moderna, Minimalista, Corporativa)
- ✅ **Edición en tiempo real** con contenteditable
- ✅ **Exportación a PDF** con html2pdf.js
- ✅ **Modo oscuro/claro** con persistencia
- ✅ **Dashboard completo** para gestionar múltiples CVs
- ✅ **100% Responsive** y optimizado
- ✅ **Auto-guardado** cada 30 segundos

## 📋 Requisitos Previos

1. **Cuenta de Firebase**
   - Crea un proyecto en [Firebase Console](https://console.firebase.google.com/)
   - Habilita Authentication (Email/Password)
   - Crea una base de datos Firestore
   - **Storage NO es necesario** (se usa base64 o URLs externas)

2. **Configuración de Firebase**
   - Obtén tu configuración de Firebase
   - Reemplaza los valores en `firebase.js`
   - **Nota:** Este proyecto NO requiere Firebase Storage (plan Pro). Las imágenes se guardan como base64 en Firestore o usando URLs externas.

## 🛠️ Instalación

1. **Clona o descarga el proyecto**

2. **Configura Firebase**
   - Abre `firebase.js`
   - Reemplaza los valores de `firebaseConfig` con tus credenciales:
   ```javascript
   const firebaseConfig = {
       apiKey: "TU_API_KEY",
       authDomain: "TU_PROJECT_ID.firebaseapp.com",
       projectId: "TU_PROJECT_ID",
       storageBucket: "TU_PROJECT_ID.appspot.com",
       messagingSenderId: "TU_SENDER_ID",
       appId: "TU_APP_ID"
   };
   ```

3. **Configura Firestore Rules** (Storage NO es necesario)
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

4. **Configura Authentication**
   - En Firebase Console, ve a Authentication
   - Habilita "Email/Password" como método de autenticación

## 📁 Estructura del Proyecto

```
CV-FITIKEY/
├── index.html              # Página principal
├── login.html              # Página de inicio de sesión
├── register.html           # Página de registro
├── dashboard.html           # Dashboard del usuario
├── editor.html             # Editor de CV
├── style.css               # Estilos principales
├── app.js                  # Funciones generales de la app
├── firebase.js             # Configuración y funciones de Firebase
├── editor.js               # Lógica del editor
├── pdf-export.js           # Funciones de exportación a PDF
├── components/             # Componentes reutilizables
│   ├── navbar.html
│   ├── footer.html
│   └── template-card.html
├── templates/              # Plantillas de CV
│   ├── template1.html      # Plantilla Moderna
│   ├── template2.html      # Plantilla Minimalista
│   └── template3.html      # Plantilla Corporativa
└── assets/                 # Recursos estáticos
    ├── logos/
    ├── icons/
    └── sample-photos/
```

## 🚀 Despliegue

### Firebase Hosting (Recomendado)

1. **Instala Firebase CLI**
   ```bash
   npm install -g firebase-tools
   ```

2. **Inicia sesión**
   ```bash
   firebase login
   ```

3. **Inicializa el proyecto**
   ```bash
   firebase init hosting
   ```

4. **Configuración**
   - Public directory: `.` (raíz del proyecto)
   - Single-page app: `No`
   - GitHub deploys: `No` (opcional)

5. **Despliega**
   ```bash
   firebase deploy --only hosting
   ```

### Netlify

1. Conecta tu repositorio de GitHub
2. Configuración de build:
   - Build command: (dejar vacío)
   - Publish directory: `.`
3. Despliega

### GitHub Pages

1. Crea un repositorio en GitHub
2. Sube todos los archivos
3. Ve a Settings > Pages
4. Selecciona la rama `main` y carpeta `/root`
5. Guarda

## 📖 Uso

1. **Registro/Login**
   - Crea una cuenta o inicia sesión
   - La sesión se mantiene activa

2. **Crear un CV**
   - En el dashboard, haz clic en "Crear Nuevo CV"
   - Selecciona una plantilla
   - Comienza a editar

3. **Editar CV**
   - Haz clic en cualquier elemento para editarlo
   - Usa la barra lateral para personalizar colores y fuentes
   - Agrega secciones según necesites
   - Los cambios se guardan automáticamente

4. **Exportar PDF**
   - Haz clic en "Exportar PDF"
   - El PDF se generará con todos los estilos

5. **Gestionar CVs**
   - En el dashboard puedes ver todos tus CVs
   - Editar, duplicar o eliminar según necesites

## 🎨 Personalización

### Colores
- Edita las variables CSS en `style.css` para cambiar los colores principales
- Cada plantilla puede tener sus propios colores

### Plantillas
- Las plantillas están en `templates/`
- Puedes crear nuevas plantillas siguiendo la estructura existente
- Asegúrate de usar los atributos `data-editable` para elementos editables

## 🔧 Tecnologías Utilizadas

- **HTML5** - Estructura
- **CSS3** - Estilos y diseño responsivo
- **JavaScript Vanilla** - Lógica de la aplicación
- **Firebase** - Backend (Auth, Firestore, Storage)
- **html2pdf.js** - Exportación a PDF
- **Font Awesome** - Iconos
- **Google Fonts** - Tipografías

## 📝 Notas Importantes

1. **Seguridad**: Asegúrate de configurar correctamente las reglas de Firestore y Storage
2. **Límites**: Firebase tiene límites en el plan gratuito, considera actualizar si esperas muchos usuarios
3. **Imágenes**: Las imágenes se guardan como base64 en Firestore (máx. 1MB) o usando URLs externas. Para imágenes grandes, usa servicios como Imgur o Cloudinary
4. **PDF**: La exportación a PDF puede tardar unos segundos dependiendo del tamaño del CV

## 🐛 Solución de Problemas

### Error de autenticación
- Verifica que Authentication esté habilitado en Firebase
- Revisa que las reglas de Firestore permitan lectura/escritura

### Error al guardar CV
- Verifica las reglas de Firestore
- Asegúrate de estar autenticado

### Error al subir imágenes
- Verifica el tamaño de la imagen (máximo 1MB para base64)
- Si la imagen es muy grande, usa una URL externa o comprímela
- Para URLs, asegúrate de que la imagen sea accesible públicamente

### PDF no se genera correctamente
- Asegúrate de que html2pdf.js esté cargado
- Revisa la consola del navegador para errores

## 📄 Licencia

Este proyecto es de código abierto y está disponible bajo la licencia MIT.

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor:
1. Fork el proyecto
2. Crea una rama para tu feature
3. Commit tus cambios
4. Push a la rama
5. Abre un Pull Request

## 📧 Soporte

Para soporte, abre un issue en el repositorio o contacta al desarrollador.

---

**CVMaster Pro** - Crea CVs profesionales en minutos ⚡

