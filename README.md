# Barcode Pro | Gestión de inventario

Aplicación web personal para administrar un catálogo de productos e inventario, generar códigos de barras y códigos QR, y exportar registros a CSV.

## Funcionalidades implementadas

- Alta, consulta, actualización y eliminación de productos.
- Persistencia de datos con SQLite.
- API HTTP para consultar y mantener productos.
- Generación de códigos de barras Code 128.
- Generación de códigos QR.
- Exportación del inventario a CSV compatible con Excel.

## Tecnologías

Python · Flask · SQLite · JavaScript · HTML · CSS

## Estructura

```text
barcode-pro/
├── app.py
├── requirements.txt
├── templates/
│   └── dashboard.html
└── static/
    ├── css/style.css
    └── js/app.js
```

## Ejecución local

Requiere Python 3.

```bash
git clone https://github.com/Clouisjean/barcode-pro.git
cd barcode-pro
python -m venv .venv
```

En Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

Abre http://127.0.0.1:5000 en el navegador.

## Competencias demostradas

Desarrollo web con Python, operaciones CRUD, persistencia relacional, diseño de endpoints, generación de códigos y exportación de datos.

## Estado y alcance

Proyecto personal de aprendizaje. No representa un sistema desplegado en producción ni una herramienta utilizada por una empresa. Antes de usarlo en un entorno real se deben añadir, entre otros controles, autenticación, autorización, validación robusta, pruebas y configuración segura de despliegue.

## Autor

Claudyson Louis Jean · [GitHub](https://github.com/Clouisjean) · [LinkedIn](https://www.linkedin.com/in/claudyson)
