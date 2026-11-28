from flask import Flask, render_template, request, send_file, jsonify, Response
import barcode
from barcode.writer import ImageWriter
import qrcode
from io import BytesIO, StringIO
import sqlite3
import csv

app = Flask(__name__)
DB_NAME = 'inventario.db'

# Inicializar la base de datos SQLite
def init_db():
    with sqlite3.connect(DB_NAME) as conn:
        cursor = conn.cursor()
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                sku TEXT NOT NULL UNIQUE,
                category TEXT NOT NULL,
                price REAL NOT NULL
            )
        ''')
        
        # Insertar datos iniciales solo si la tabla está vacía
        cursor.execute('SELECT COUNT(*) FROM products')
        if cursor.fetchone() == 0:
            initial_data = [
                ('Wireless Mouse', 'WM-001', 'Electronics', 29.99),
                ('Mechanical Keyboard', 'KB-002', 'Accessories', 79.99),
                ('Headphones', 'HD-003', 'Electronics', 59.99)
            ]
            cursor.executemany('INSERT INTO products (name, sku, category, price) VALUES (?, ?, ?, ?)', initial_data)
        conn.commit()

@app.route('/')
def index():
    return render_template('dashboard.html')

# API: Obtener todos los productos
@app.route('/api/products', methods=['GET'])
def get_products():
    with sqlite3.connect(DB_NAME) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute('SELECT * FROM products ORDER BY id ASC').fetchall()
        products = [dict(row) for row in rows]
    return jsonify(products)

# API: Guardar un producto nuevo (o actualizar si el SKU ya existe)
@app.route('/api/products', methods=['POST'])
def add_product():
    data = request.json
    name = data.get('name', '').strip()
    sku = data.get('sku', '').strip().upper()
    category = data.get('category', 'Electronics')
    price = float(data.get('price', 0))

    with sqlite3.connect(DB_NAME) as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO products (name, sku, category, price)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(sku) DO UPDATE SET
                name=excluded.name,
                category=excluded.category,
                price=excluded.price
        ''', (name, sku, category, price))
        conn.commit()
    return jsonify({'status': 'success'})

# Nuevo: Actualizar un producto existente por ID
@app.route('/api/products/<int:product_id>', methods=['PUT'])
def update_product(product_id):
    data = request.json
    name = data.get('name', '').strip()
    sku = data.get('sku', '').strip().upper()
    category = data.get('category', 'Electronics')
    price = float(data.get('price', 0))

    try:
        with sqlite3.connect(DB_NAME) as conn:
            conn.execute('''
                UPDATE products 
                SET name = ?, sku = ?, category = ?, price = ?
                WHERE id = ?
            ''', (name, sku, category, price, product_id))
            conn.commit()
        return jsonify({'status': 'updated'})
    except sqlite3.IntegrityError:
        return jsonify({'status': 'error', 'message': 'El SKU ya existe en otro producto'}), 400

# API: Eliminar un producto
@app.route('/api/products/<int:product_id>', methods=['DELETE'])
def delete_product(product_id):
    with sqlite3.connect(DB_NAME) as conn:
        conn.execute('DELETE FROM products WHERE id = ?', (product_id,))
        conn.commit()
    return jsonify({'status': 'deleted'})

# Generar imagen del código de barras
@app.route('/generate', methods=['POST'])
def generate_code():
    sku = request.form.get('sku', '000000').strip() or '000000'
    code_type = request.form.get('code_type', 'barcode')
    buffer = BytesIO()

    if code_type == 'qr':
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_L,
            box_size=8,
            border=2,
        )
        qr.add_data(sku)
        qr.make(fit=True)
        img = qr.make_image(fill_color="black", back_color="white")
        img.save(buffer, format="PNG")
    else:
        code128 = barcode.get_barcode_class('code128')
        writer_options = {
            'module_width': 0.3,
            'module_height': 12.0,
            'font_size': 10,
            'text_distance': 4.0,
            'quiet_zone': 2.0,
            'write_text': False
        }
        bc = code128(sku, writer=ImageWriter())
        bc.write(buffer, options=writer_options)

    buffer.seek(0)
    return send_file(buffer, mimetype='image/png', as_attachment=False)

# Exportar inventario a CSV compatible con Excel
@app.route('/export-csv')
def export_csv():
    with sqlite3.connect(DB_NAME) as conn:
        rows = conn.execute('SELECT id, name, sku, category, price FROM products ORDER BY id ASC').fetchall()

    si = StringIO()
    si.write('\ufeff')
    cw = csv.writer(si, delimiter=';')
    cw.writerow(['ID', 'Product Name', 'SKU', 'Category', 'Price (USD)'])
    cw.writerows(rows)

    return Response(
        si.getvalue(),
        mimetype="text/csv",
        headers={"Content-disposition": "attachment; filename=inventario_productos.csv"}
    )

if __name__ == '__main__':
    init_db()
    # host='0.0.0.0' permite abrir la app desde el celular en la misma red Wi-Fi
    app.run(host='0.0.0.0', port=5000, debug=True)