# 🚀 Inicio Rápido - CVMaster Pro

Guía rápida para poner en marcha CVMaster Pro en 5 minutos.

## ⚡ Pasos Rápidos

### 1. Configurar Firebase (3 minutos)

1. **Crear proyecto en Firebase**
   - Ve a https://console.firebase.google.com/
   - Clic en "Add project"
   - Sigue el asistente

2. **Habilitar servicios**
   - **Authentication** → Email/Password → Enable
   - **Firestore Database** → Create database → Start in test mode
   - **Storage NO es necesario** (este proyecto usa base64 o URLs)

3. **Obtener configuración**
   - Configuración del proyecto → App web → Copia la configuración
   - Pégala en `firebase.js` (reemplaza los valores)

### 2. Configurar Reglas (1 minuto)

**Firestore Rules:**
```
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

**Storage NO es necesario** - Las imágenes se guardan como base64 en Firestore o usando URLs externas.

### 3. Probar Localmente (1 minuto)

1. Abre `index.html` en tu navegador
2. O usa un servidor local:
   ```bash
   # Python
   python -m http.server 8000
   
   # Node.js
   npx http-server
   ```
3. Ve a http://localhost:8000

### 4. Desplegar (Opcional)

**Firebase Hosting:**
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
firebase deploy
```

**Netlify:**
- Arrastra la carpeta a netlify.com
- ¡Listo!

## ✅ Verificación

- [ ] Firebase configurado
- [ ] Reglas configuradas
- [ ] Puedes registrarte
- [ ] Puedes crear un CV
- [ ] Puedes exportar a PDF

## 🎯 Próximos Pasos

1. Personaliza los colores en `style.css`
2. Agrega más plantillas en `templates/`
3. Personaliza el contenido en `index.html`

## 🆘 Problemas Comunes

**"Firebase: Error (auth/unauthorized-domain)"**
→ Agrega tu dominio en Firebase Console > Authentication > Settings

**"Permission denied"**
→ Verifica las reglas de Firestore/Storage

**PDF no se genera**
→ Verifica la consola del navegador

## 📚 Documentación Completa

- **README.md** - Documentación completa
- **DEPLOY.md** - Guía de despliegue detallada

---

¡Listo para crear CVs profesionales! 🎉

