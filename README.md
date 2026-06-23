# 📱 Digital Mouse (Space HUD)

**Digital Mouse** es un proyecto interactivo de vanguardia que transforma tu teléfono celular en un mouse digital y trackpad de ultra-baja latencia para tu computadora. 

<img width="563" height="1218" alt="IMG_8969" src="https://github.com/user-attachments/assets/03dbc0b3-1192-410e-b262-7391f5603613" />

El proyecto consta de dos partes coordinadas a través de redes locales (Wi-Fi WebSockets):

1. **PC Server (Node.js o Python)**: Un servidor de control ligero y multiplataforma (macOS, Windows, Linux) que mueve el cursor y simula clics reales. Puedes usar **Node.js (recomendado)** para máxima simplicidad, o **Python** como alternativa. Incluye un **servidor HTTP con Web Companion** para usar tu teléfono de inmediato en su navegador web móvil simplemente escaneando un código QR.

2. **Mobile App (React Native Expo)**: Una aplicación móvil nativa con sensores giroscópicos avanzados de 60 FPS, HUD visual holográfico con cámara integrada, vibraciones mecánicas y amplios temas de personalización.

---

## ✨ Características Principales

*   **⚡ Conexión Wi-Fi**: Usa el servidor Node para latencia Wi-Fi ultrabaja escaneando el código QR.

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
*   **Modo Wi-Fi**: Tener el celular y la computadora conectados a la misma red. Node.js 16+ o Python 3+.
*   **Modo Bluetooth**: Python 3+ con las librerías instaladas (`pip install bless pyautogui`).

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

**Eso es todo.** El servidor generará un código QR en la terminal. Escanéalo con tu celular seleccionando el modo **Wi-Fi** y conecta en segundos.

---

<!-- Bluetooth server removed: BLE option deprecated -->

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

## 📱 2. Guía de Despliegue en Celular (Custom Dev Client)

> **Nota:** Si necesitas características nativas (cámara, sensores o plugins nativos), utiliza un Dev Client personalizado o `expo run:ios` / `expo run:android`.

### Paso 1: Instalar Dependencias
Navega a la carpeta de la app móvil:
```bash
cd mouse-app
npm install --legacy-peer-deps
```

### Paso 2: Compilar e Instalar en tu Celular (Localmente)

cd mouse-app: npx expo start

1. **Conecta tu celular (iPhone o Android) a tu computadora por cable USB.**
2. Compila la aplicación nativa ejecutando uno de los siguientes comandos:

**Para iPhone (Requiere Mac con Xcode instalado):**
```bash
npx expo run:ios
```

**Para Android (Requiere Android Studio instalado):**
```bash
npx expo run:android
```

3. El sistema descargará las plantillas nativas y compilará la app (`.apk` o `.ipa`) instalándola directamente en tu celular.
4. **¡Listo!** Abre la app "Digital Mouse" en tu teléfono. A partir de ahora, cualquier cambio que guardes en el código se reflejará instantáneamente por Wi-Fi, igual que antes.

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

## 📱 4. Guía de Configuración en el Celular (iOS / iPhone 11 Pro) ⚙️

Al desplegar aplicaciones de desarrollo locales directamente en tu iPhone por primera vez, Apple aplica medidas de seguridad avanzadas que requieren configurar dos aspectos fundamentales:

### Paso A: Confiar en el Dispositivo (Desarrollador No Confiable) 🔒
Cuando instalas la app por primera vez usando una cuenta de desarrollo personal gratuita, iOS te impedirá abrirla y mostrará el aviso *"Desarrollador no confiable"*. Para solucionarlo:
1. Abre **Ajustes** (Settings) en tu iPhone.
2. Dirígete a **General**.
3. Baja y selecciona **Gestión de dispositivos y VPN** (o *Gestión de perfiles y dispositivos*).
4. Bajo la sección *App de desarrollador*, pulsa sobre tu dirección de correo (Apple ID) asociada a la firma de desarrollo.
5. Presiona **Confiar en "... tu correo ..."** y confirma pulsando **Confiar** en el cuadro de diálogo.

### Paso B: Activar el Modo Desarrollador (Developer Mode) 🛠️
Si utilizas iOS 16 o superior en tu iPhone 11 Pro, Apple requiere activar explícitamente el Modo Desarrollador para poder ejecutar aplicaciones compiladas localmente:
1. Abre **Ajustes** en tu iPhone.
2. Ve a **Privacidad y seguridad** (Privacy & Security).
3. Desplázate hacia el final de la pantalla y pulsa en **Modo de desarrollador** (Developer Mode).
4. Activa el interruptor.
5. El iPhone se reiniciará automáticamente. Al encenderse, desbloquea la pantalla, pulsa en **Activar** en el mensaje emergente y escribe el código de tu iPhone para confirmar.

---
<img width="563" height="1218" alt="IMG_8966" src="https://github.com/user-attachments/assets/8f8609d9-3722-4fcc-b03e-c7df41fc18af" />

<img width="563" height="1218" alt="IMG_8967" src="https://github.com/user-attachments/assets/45bbc1e1-bb29-4b26-8796-fc46f3d72cfb" />

<img width="563" height="1218" alt="IMG_8970" src="https://github.com/user-attachments/assets/330893ee-33a7-4ade-8921-eb261ea77108" />

<img width="563" height="1218" alt="IMG_8968" src="https://github.com/user-attachments/assets/e254a4bb-8516-4d6f-a442-2f1438379223" />

<img width="563" height="1218" alt="IMG_8971" src="https://github.com/user-attachments/assets/225279d5-fd87-48e3-9c34-360d8a651234" />

<img width="563" height="1218" alt="IMG_8972" src="https://github.com/user-attachments/assets/12851eda-9519-4c8b-b028-dd84c5d8d757" />

<img width="563" height="1218" alt="IMG_8974" src="https://github.com/user-attachments/assets/c9a2bada-d008-4c58-b624-d8bd20423d29" />

<img width="563" height="1218" alt="IMG_8973" src="https://github.com/user-attachments/assets/f1617a19-ef35-4969-95c3-2150171d39f9" />




**Creado por / By:** Juan Sanz
