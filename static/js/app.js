let inventory = [];
let generatedCount = 0;
let currentCodeType = 'barcode';
let currentSelectedItem = null;

async function fetchCodeImage(sku, type = 'barcode') {
    const formData = new FormData();
    formData.append('sku', sku);
    formData.append('code_type', type);
    const response = await fetch('/generate', { method: 'POST', body: formData });
    const blob = await response.blob();
    return URL.createObjectURL(blob);
}

function setCodeType(type) {
    currentCodeType = type;
    document.getElementById('btnBarcode').classList.toggle('active', type === 'barcode');
    document.getElementById('btnQR').classList.toggle('active', type === 'qr');
    document.getElementById('statFormat').textContent = type === 'barcode' ? 'Code 128' : 'QR Code';
    if (currentSelectedItem) updatePreview(currentSelectedItem);
}

async function updatePreview(item) {
    if (!item) return;
    currentSelectedItem = item;
    const imgUrl = await fetchCodeImage(item.sku, currentCodeType);
    document.getElementById('previewImg').src = imgUrl;
    document.getElementById('previewImg').style.display = 'inline-block';
    document.getElementById('previewSku').textContent = item.sku;
    document.getElementById('previewDetails').textContent = `${item.name} • $${parseFloat(item.price).toFixed(2)}`;
}

async function loadInventory() {
    const response = await fetch('/api/products');
    inventory = await response.json();
    renderTable(inventory);
    await renderRecentCards();
    
    document.getElementById('statTotal').textContent = inventory.length;
    if (generatedCount === 0) generatedCount = inventory.length;
    document.getElementById('statGenerated').textContent = generatedCount;
}

function renderTable(items) {
    const tbody = document.getElementById('inventoryBody');
    tbody.innerHTML = '';

    items.forEach((item, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>${item.name}</td>
            <td><strong>${item.sku}</strong></td>
            <td>${item.category}</td>
            <td>$${parseFloat(item.price).toFixed(2)}</td>
            <td>
                <button class="btn-icon" onclick='updatePreview(${JSON.stringify(item)})' title="Ver código">👁️</button>
                <button class="btn-icon" onclick='startEdit(${JSON.stringify(item)})' title="Editar">✏️</button>
                <button class="btn-icon" onclick="deleteProduct(${item.id})" title="Eliminar">🗑️</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function startEdit(item) {
    document.getElementById('edit_id').value = item.id;
    document.getElementById('product_name').value = item.name;
    document.getElementById('sku').value = item.sku;
    document.getElementById('category').value = item.category;
    document.getElementById('price').value = item.price;

    document.getElementById('formTitle').textContent = `✏️ Editing: ${item.sku}`;
    const submitBtn = document.getElementById('submitBtn');
    submitBtn.textContent = '💾 Save Changes';
    submitBtn.classList.add('edit-mode');
    document.getElementById('cancelEditBtn').style.display = 'inline-block';

    document.getElementById('formCard').scrollIntoView({ behavior: 'smooth' });
}

function cancelEdit() {
    document.getElementById('barcodeForm').reset();
    document.getElementById('edit_id').value = '';
    document.getElementById('formTitle').textContent = '📦 Product Registration';
    const submitBtn = document.getElementById('submitBtn');
    submitBtn.textContent = '|||||| Generate & Save Product';
    submitBtn.classList.remove('edit-mode');
    document.getElementById('cancelEditBtn').style.display = 'none';
}

function filterInventory() {
    const query = document.getElementById('searchInput').value.toLowerCase();
    const filtered = inventory.filter(item => 
        item.name.toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
    );
    renderTable(filtered);
}

async function renderRecentCards() {
    const recentContainer = document.getElementById('recentCards');
    recentContainer.innerHTML = '';
    const lastThree = inventory.slice(-3);

    for (const item of lastThree) {
        const imgUrl = await fetchCodeImage(item.sku, 'barcode');
        const div = document.createElement('div');
        div.className = 'mini-card';
        div.onclick = () => updatePreview(item);
        div.innerHTML = `
            <img src="${imgUrl}" alt="${item.sku}">
            <div class="sku">${item.sku}</div>
            <div class="name">${item.name}</div>
            <div class="price">$${parseFloat(item.price).toFixed(2)}</div>
        `;
        recentContainer.appendChild(div);
    }
}

document.getElementById('barcodeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('edit_id').value;
    const productData = {
        name: document.getElementById('product_name').value,
        sku: document.getElementById('sku').value.toUpperCase(),
        category: document.getElementById('category').value,
        price: document.getElementById('price').value
    };

    if (editId) {
        const res = await fetch(`/api/products/${editId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productData)
        });
        if (!res.ok) {
            const err = await res.json();
            alert(err.message);
            return;
        }
        cancelEdit();
    } else {
        await fetch('/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productData)
        });
        generatedCount++;
        document.getElementById('barcodeForm').reset();
    }

    document.getElementById('searchInput').value = '';
    await updatePreview(productData);
    await loadInventory();
});

async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product?')) return;
    await fetch(`/api/products/${id}`, { method: 'DELETE' });
    await loadInventory();
}

function downloadBarcode() {
    const img = document.getElementById('previewImg');
    if (!img.src || img.style.display === 'none') return;
    const link = document.createElement('a');
    link.href = img.src;
    const prefix = currentCodeType === 'qr' ? 'QR_' : 'BAR_';
    link.download = `${prefix}${document.getElementById('previewSku').textContent}.png`;
    link.click();
}

function clearPreview() {
    currentSelectedItem = null;
    document.getElementById('previewImg').style.display = 'none';
    document.getElementById('previewSku').textContent = '---';
    document.getElementById('previewDetails').textContent = 'Select or generate a product';
}

window.onload = async () => {
    await loadInventory();
    if (inventory.length > 0) await updatePreview(inventory);
};