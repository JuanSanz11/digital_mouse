import asyncio
import json
import socket
import sys
import threading
import websockets
import pyautogui
import qrcode

# Disable pyautogui fail-safe to prevent the server from crashing if the cursor hits the screen edges
pyautogui.FAILSAFE = False
pyautogui.PAUSE = 0.0  # Set to 0.0 for maximum real-time responsiveness

active_connections = set()

# Get the local IP address of the PC
def get_local_ip():
    try:
        # Create a dummy socket connection to resolve the primary local IP address
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        local_ip = s.getsockname()[0]
        s.close()
        return local_ip
    except Exception:
        return "127.0.0.1"

# Basic Async HTTP Server to host the Web Client without extra library dependencies
async def handle_http(reader, writer):
    data = await reader.read(1024)
    request = data.decode("utf-8", errors="ignore")
    
    # We only care about GET requests for the client UI
    if "GET " in request:
        try:
            with open("web_client.html", "r", encoding="utf-8") as f:
                content = f.read()
            response = (
                "HTTP/1.1 200 OK\r\n"
                "Content-Type: text/html; charset=utf-8\r\n"
                f"Content-Length: {len(content.encode('utf-8'))}\r\n"
                "Connection: close\r\n\r\n"
                f"{content}"
            )
        except FileNotFoundError:
            response = "HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\nFile Not Found: web_client.html"
        except Exception as e:
            err_msg = f"Internal Server Error: {str(e)}"
            response = f"HTTP/1.1 500 Internal Server Error\r\nConnection: close\r\n\r\n{err_msg}"
        
        writer.write(response.encode("utf-8"))
        await writer.drain()
    
    writer.close()
    await writer.wait_closed()

# WebSocket server handler for real-time cursor control
async def websocket_handler(websocket):
    print(f"\n[🟢 WebSocket] Celular conectado desde: {websocket.remote_address[0]}:{websocket.remote_address[1]}")
    active_connections.add(websocket)
    try:
        async for message in websocket:
            try:
                data = json.loads(message)
                msg_type = data.get("type")
                
                if msg_type == "move":
                    dx = float(data.get("dx", 0))
                    dy = float(data.get("dy", 0))
                    pyautogui.moveRel(dx, dy)
                    
                elif msg_type == "click":
                    btn = data.get("button", "left")
                    pyautogui.click(button=btn)
                    
                elif msg_type == "scroll":
                    dy = int(data.get("dy", 0))
                    # Native scrolling: negative for down, positive for up. Adjust multiplier as needed
                    pyautogui.scroll(dy)
                    
                elif msg_type == "mousedown":
                    btn = data.get("button", "left")
                    pyautogui.mouseDown(button=btn)
                    
                elif msg_type == "mouseup":
                    btn = data.get("button", "left")
                    pyautogui.mouseUp(button=btn)
                    
            except Exception as e:
                # Catch silent drawing or out-of-screen boundary exceptions
                pass
    except websockets.exceptions.ConnectionClosed:
        print(f"\n[🔴 WebSocket] Celular desconectado: {websocket.remote_address[0]}:{websocket.remote_address[1]}")
    finally:
        active_connections.remove(websocket)

async def main():
    local_ip = get_local_ip()
    http_port = 8080
    ws_port = 8765
    
    web_url = f"http://{local_ip}:{http_port}"
    ws_url = f"ws://{local_ip}:{ws_port}"
    
    print("\n" + "="*60)
    print("        🚀 SERVIDOR MOUSE DIGITAL INICIADO CORRECTAMENTE 🚀")
    print("="*60)
    print(f"\n💻 IP Local del Servidor: {local_ip}")
    print(f"🌐 Cliente Web (Abre en tu celular): {web_url}")
    print(f"🔌 Servidor WebSocket (App Móvil):   {ws_url}")
    print("\n📱 Escanea el código QR inferior con tu celular para conectar al instante:")
    
    # Generate and print QR code in ASCII directly in the terminal
    qr = qrcode.QRCode(version=1, box_size=1, border=4)
    qr.add_data(web_url)
    qr.make()
    
    # We print the QR code in a terminal-friendly compact format
    qr.print_ascii(invert=True)
    
    print("="*60)
    print("Presiona Ctrl+C en esta terminal para detener el servidor.")
    print("="*60 + "\n")
    
    # Start both the HTTP server and WebSocket server concurrently
    http_server = await asyncio.start_server(handle_http, "0.0.0.0", http_port)
    ws_server = await websockets.serve(websocket_handler, "0.0.0.0", ws_port)
    
    # Keep the server running
    async with http_server, ws_server:
        await asyncio.gather(
            http_server.serve_forever(),
            ws_server.wait_closed()
        )

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n👋 Servidor apagado ordenadamente. ¡Hasta luego!")
        sys.exit(0)
