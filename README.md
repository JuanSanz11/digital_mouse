# 📱 Digital Mouse (Space HUD)

**Digital Mouse** es un proyecto interactivo de vanguardia que transforma tu teléfono celular en un mouse digital y trackpad de ultra-baja latencia para tu computadora. 

El proyecto consta de dos partes coordinadas a través de redes locales (Wi-Fi WebSockets):
1. **PC Server (Node.js o Python)**: Un servidor de control ligero y multiplataforma (macOS, Windows, Linux) que mueve el cursor y simula clics reales. Puedes usar **Node.js (recomendado)** para máxima simplicidad, o **Python** como alternativa. Incluye un **servidor HTTP con Web Companion** para usar tu teléfono de inmediato en su navegador web móvil simplemente escaneando un código QR.
2. **Mobile App (React Native Expo)**: Una aplicación móvil nativa con sensores giroscópicos avanzados de 60 FPS, HUD visual holográfico con cámara integrada, vibraciones mecánicas y amplios temas de personalización.

---

## ✨ Características Principales

*   **⚡ Conectividad Instantánea (QR-Code)**: Al iniciar el servidor en tu PC, se genera un código QR en la terminal. Escanéalo y conecta tu celular en menos de 2 segundos sin necesidad de emparejamiento manual por Bluetooth.
*   **🎯 Doble Modo de Seguimiento**:
    *   *Modo Giroscopio (Air Mouse)*: Controla el cursor moviendo el celular en el aire (como un puntero láser o control de consola), aplicando filtros de software contra micro-temblores.
    *   *Modo Flujo Óptico (Cámara)*: Permite deslizar el teléfono sobre una mesa o alfombrilla de mouse. Utiliza la cámara trasera, reduciendo la resolución de los cuadros en tiempo real en un lienzo de `64x48` para aplicar un algoritmo de coincidencia de bloques (SAD Block Matching) a 60 FPS.
*   **⚙️ Embrague de Movimiento (Clutch)**: Simula el comportamiento ergonómico de levantar un mouse físico. Solo se registra movimiento mientras presionas el pad inferior ("Mantén para mover"), permitiéndote reposicionar tu mano cómodamente.
*   **🥁 Retroalimentación Háptica Dual**: Simulación realista de clics e interruptores mecánicos. Utiliza **vibraciones por hardware nativas** y un **sintetizador Web Audio API** que simula auditiva y físicamente el muelle elástico de un mouse al pulsar los botones o girar la rueda de scroll.
*   **🎨 Personalización Avanzada**:
    *   *Temas Visuales*: **Cyberpunk Neon** (Cyan/Magenta neón puro), **Liquid Glass** (Orejitas de gato y ojitos con rosa/magenta), **Monochrome Tech** (Blanco minimalista) y **Retro Windows 95** (Diseño clásico con botones cuadrados).
    *   *Estructura del Mouse*: Silueta curva ergonómica, diseño stealth angular o trackball clásico.

---

## 📁 Estructura del Proyecto

```text
mouse_command/
├── mouse-server/          # Servidor en PC (Node.js o Python)
│   ├── package.json       # Dependencias de Node.js
│   ├── server.js          # Servidor Node.js (RECOMENDADO)
│   ├── requirements.txt   # Dependencias de Python (alternativa)
│   ├── server.py          # Servidor Python (alternativa)
│   ├── venv/              # Entorno virtual Python (opcional)
│   └── web_client.html    # Aplicación Web Companion (HTML5/JS)
├── mouse-app/             # Aplicación Móvil en React Native Expo
│   ├── components/
│   │   ├── Customizer.tsx   # Panel de temas y sensibilidad
│   │   └── VirtualMouse.tsx # Botones, Scroll y Trackball
│   ├── hooks/
│   │   └── useMouseSocket.ts# Conexión WebSocket autogestionada
│   ├── App.tsx            # Punto de entrada de la aplicación móvil
│   ├── app.json           # Configuración de permisos de Expo
│   ├── package.json       # Dependencias móviles
│   └── tsconfig.json      # Configuración de TypeScript
├── .gitignore             # Exclusiones de control de versiones Git
└── README.md              # Documentación del proyecto
```

---

## 💻 1. Instrucciones del Servidor en PC

El servidor funciona en macOS, Windows y Linux. Puedes elegir entre dos opciones: **Node.js (recomendado)** o **Python**.

### Requisitos Previos
*   Tener el celular y la computadora conectados a la misma red Wi-Fi.
*   **Opción Node.js**: Node.js 16+ (descargar desde [nodejs.org](https://nodejs.org/))
*   **Opción Python**: Python 3+ (incluido por defecto en macOS)

---

### 🟢 Opción A: Servidor Node.js (RECOMENDADO - Más simple)

Navega a la carpeta del servidor:
```bash
cd mouse-server
```

Instala las dependencias:
```bash
npm install
```

Inicia el servidor:
```bash
npm start
```

**Eso es todo.** El servidor generará un código QR en la terminal. Escanéalo con tu celular y conecta en segundos.

---

### 🐍 Opción B: Servidor Python (Alternativa)

Si prefieres usar Python en lugar de Node.js:

Navega a la carpeta del servidor:
```bash
cd mouse-server
```

**Selecciona una de las siguientes dos opciones** para instalar las dependencias:

#### Sub-opción B1: Usar un Entorno Virtual (Recomendado)
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python3 server.py
```

#### Sub-opción B2: Forzar Instalación Global
```bash
pip3 install -r requirements.txt --break-system-packages
python3 server.py
```

---

### ¿Cuál debería usar?

| Aspecto | Node.js | Python |
|--------|---------|--------|
| **Instalación** | ✅ Muy simple (npm install) | ⚠️ Requiere venv |
| **Compatibilidad** | ✅ Windows/macOS/Linux | ✅ Windows/macOS/Linux |
| **Velocidad Setup** | ✅ Rápida (~30s) | ⚠️ Más lenta (~2min) |
| **Recomendación** | ✅ **PRIMERA OPCIÓN** | ⚠️ Alternativa |

**Nota:** Ambos servidores funcionan exactamente igual. Elige el que prefieras.

---

## 📱 2. Guía de Despliegue en Expo Go (React Native)

Si deseas compilar y ejecutar la aplicación nativa en tu celular:

### Paso 1: Instalar Node.js en tu Mac (Solo la primera vez)
1. Ve a la página oficial **[nodejs.org](https://nodejs.org/)**.
2. Descarga la versión **LTS** (recomendada y más estable).
3. Abre el archivo descargado (`.pkg`) y sigue el instalador de macOS.
4. Confirma la instalación en tu terminal corriendo `node -v` y `npm -v`.

### Paso 2: Descargar Dependencias (Ignorando Restricciones de Peer Deps)
Navega a la carpeta de la app móvil desde la raíz del proyecto:
```bash
cd mouse-app
```
Instala los paquetes nativos **ignorando conflictos de tipos cruzados entre React 18 y 19**:
```bash
npm install --legacy-peer-deps
```

### Paso 3: Iniciar el Servidor de Expo
Inicia el motor de desarrollo limpiando cualquier caché residual previa de compilación:
```bash
npx expo start --clear
```
Aparecerá un código QR grande en la terminal.

### Paso 4: Abrir la App en tu Celular
1. Descarga e instala **Expo Go** gratis en tu celular (iOS App Store o Google Play Store).
2. Asegúrate de que **tu celular y tu Mac estén en la misma red Wi-Fi**.
3. Abre la app:
   *   **En Android**: Abre **Expo Go**, toca **"Scan QR Code"** y apunta a la terminal de tu Mac.
   *   **En iPhone**: Abre la **Cámara nativa del iPhone**, apunta al código QR y toca la notificación amarilla que dice *"Abrir en Expo Go"*.
4. Espera a que cargue al 100%, ingresa la IP de tu PC que muestra la terminal del servidor (generada por `npm start` o `python3 server.py`), y pulsa **"CONECTAR HUD"**.

---

## 🚨 3. Solución de Problemas (FAQ)

### 1. ¿Por qué no se mueve el mouse desde el celular?
*   **Embrague (Clutch) Desactivado 🖐️**: Por defecto, debes **mantener presionado** el pad inferior que dice **"Mantén para mover"** en tu celular mientras mueves el dispositivo. Si quieres movimiento continuo sin presionar nada, entra a **⚙️ Configuración / Personalizar** y cambia "Clutch" a **"Continuo"**.
*   **Servidor Apagado 💻**: La app del móvil no puede controlar la PC a menos que el servidor esté activo. Asegúrate de tener corriendo:
    *   **Node.js**: `npm start` (en carpeta `mouse-server/`)
    *   **Python**: `python3 server.py` (en carpeta `mouse-server/`)
*   **Diferente Red Wi-Fi 🌐**: Tu computadora y tu celular deben compartir exactamente el mismo router Wi-Fi.

### 2. Error de Expo: `EMFILE: too many open files, watch` 💥
*   **El problema**: macOS tiene un límite bajo para la monitorización de archivos por parte de Node.js, lo que colapsa el vigilante de Metro.
*   **La solución rápida**: Antes de iniciar la app, eleva los límites en tu terminal corriendo:
    ```bash
    ulimit -n 10000
    ```
*   **La solución definitiva**: Instala **Watchman** (utilidad optimizada de Facebook) usando Homebrew:
    ```bash
    brew install watchman
    ```

### 3. Error de npm: `ERESOLVE could not resolve dependency` 📦
*   **El problema**: Conflictos estrictos de compatibilidad cruzada de dependencias al compilar tipos de React en el gestor npm.
*   **La solución**: Corre la instalación utilizando la bandera de retrocompatibilidad:
    ```bash
    npm install --legacy-peer-deps
    ```
