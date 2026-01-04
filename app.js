/*
 * Lógica de la aplicación Colección Stranger Things
 *
 * Esta aplicación almacena los artículos en localStorage. Cada artículo es un objeto
 * con los campos: id, name, category, condition, purchaseDate, purchasePrice,
 * estimatedPrice, notes. Se cargan al iniciar y se renderizan en una tabla.
 */

// Array global que contiene todos los artículos
let collection = [];
let editingId = null;

// Elementos del DOM
const addForm = document.getElementById('add-form');
const collectionTableBody = document.querySelector('#collection-table tbody');
const searchInput = document.getElementById('search-input');
const exportButton = document.getElementById('export-button');
const estimateButton = document.getElementById('estimate-button');
const imageInput = document.getElementById('item-image');
const scanBtn = document.getElementById('scan-button');
const scannerModal = document.getElementById('scanner-modal');
const closeScannerBtn = document.getElementById('close-scanner');
let html5QrCode = null;

// Cargar datos almacenados en localStorage
function loadCollection() {
  const stored = localStorage.getItem('st_collection');
  if (stored) {
    try {
      collection = JSON.parse(stored);
    } catch (e) {
      console.error('Error al parsear localStorage', e);
      collection = [];
    }
  }
}

// Guardar colección en localStorage
function saveCollection() {
  localStorage.setItem('st_collection', JSON.stringify(collection));
}

// Generar un identificador único simple
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// Renderizar la tabla
function renderTable() {
  // Limpiar la tabla
  collectionTableBody.innerHTML = '';
  // Obtener filtro de búsqueda
  const filter = searchInput.value.toLowerCase();
  collection
    .filter(item => item.name.toLowerCase().includes(filter))
    .forEach(item => {
      const tr = document.createElement('tr');
      // Imagen
      const tdImg = document.createElement('td');
      tdImg.setAttribute('data-label', 'Imagen');
      if (item.image) {
        const img = document.createElement('img');
        img.src = item.image;
        img.alt = item.name;
        img.className = 'thumbnail';
        tdImg.appendChild(img);
      } else {
        tdImg.textContent = '—';
      }
      tr.appendChild(tdImg);
      // Nombre
      const tdName = document.createElement('td');
      tdName.textContent = item.name;
      tdName.setAttribute('data-label', 'Nombre');
      tr.appendChild(tdName);
      // Categoría
      const tdCategory = document.createElement('td');
      tdCategory.textContent = item.category;
      tdCategory.setAttribute('data-label', 'Categoría');
      tr.appendChild(tdCategory);
      // Estado
      const tdCondition = document.createElement('td');
      tdCondition.textContent = item.condition;
      tdCondition.setAttribute('data-label', 'Estado');
      tr.appendChild(tdCondition);
      // Fecha compra
      const tdDate = document.createElement('td');
      tdDate.textContent = item.purchaseDate || '';
      tdDate.setAttribute('data-label', 'Fecha compra');
      tr.appendChild(tdDate);
      // Precio compra
      const tdPrice = document.createElement('td');
      tdPrice.textContent = item.purchasePrice ? item.purchasePrice.toFixed(2) : '';
      tdPrice.setAttribute('data-label', 'Precio compra (€)');
      tr.appendChild(tdPrice);
      // Precio estimado
      const tdEstimated = document.createElement('td');
      tdEstimated.textContent = item.estimatedPrice ? item.estimatedPrice.toFixed(2) : '';
      tdEstimated.setAttribute('data-label', 'Precio estimado (€)');
      tr.appendChild(tdEstimated);
      // Acciones
      const tdActions = document.createElement('td');
      tdActions.setAttribute('data-label', 'Acciones');
      // Botón editar
      const editBtn = document.createElement('button');
      editBtn.textContent = 'Editar';
      editBtn.className = 'action';
      editBtn.addEventListener('click', () => startEdit(item.id));
      tdActions.appendChild(editBtn);
      // Botón eliminar
      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Eliminar';
      deleteBtn.className = 'action delete';
      deleteBtn.addEventListener('click', () => deleteItem(item.id));
      tdActions.appendChild(deleteBtn);
      // Botón buscar precio
      const priceBtn = document.createElement('button');
      priceBtn.textContent = 'Buscar precio';
      priceBtn.className = 'action';
      priceBtn.addEventListener('click', () => openPriceSearch(item.name));
      tdActions.appendChild(priceBtn);
      tr.appendChild(tdActions);
      collectionTableBody.appendChild(tr);
    });
}

// Convertir un archivo a base64 para almacenarlo en localStorage
function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
    reader.readAsDataURL(file);
  });
}

// Añadir o actualizar un artículo
async function addOrUpdateItem(event) {
  event.preventDefault();
  const nameInput = document.getElementById('item-name');
  const categoryInput = document.getElementById('item-category');
  const conditionInput = document.getElementById('item-condition');
  const dateInput = document.getElementById('item-date');
  const priceInput = document.getElementById('item-price');
  const estimatedInput = document.getElementById('item-estimated-price');
  const notesInput = document.getElementById('item-notes');
  const name = nameInput.value.trim();
  if (!name) return;
  // Procesar imagen, si existe
  let imageData = null;
  if (imageInput && imageInput.files && imageInput.files[0]) {
    try {
      imageData = await toBase64(imageInput.files[0]);
    } catch (e) {
      console.error('Error convirtiendo imagen a base64', e);
    }
  }
  const data = {
    id: editingId ? editingId : generateId(),
    name,
    category: categoryInput.value,
    condition: conditionInput.value,
    purchaseDate: dateInput.value,
    purchasePrice: priceInput.value ? parseFloat(priceInput.value) : null,
    estimatedPrice: estimatedInput.value ? parseFloat(estimatedInput.value) : null,
    notes: notesInput.value.trim(),
    image: imageData
  };
  if (editingId) {
    // Actualizar artículo existente
    const index = collection.findIndex(item => item.id === editingId);
    if (index !== -1) {
      collection[index] = data;
    }
    editingId = null;
  } else {
    // Añadir nuevo
    collection.push(data);
  }
  saveCollection();
  renderTable();
  addForm.reset();
  // Vaciar el campo de imagen manualmente (reset no siempre vacía file inputs)
  if (imageInput) imageInput.value = '';
  // Restaurar texto del botón de envío
  addForm.querySelector('button[type="submit"]').textContent = 'Añadir a la colección';
}

// Iniciar edición de un artículo
function startEdit(id) {
  const item = collection.find(it => it.id === id);
  if (!item) return;
  editingId = id;
  document.getElementById('item-name').value = item.name;
  document.getElementById('item-category').value = item.category;
  document.getElementById('item-condition').value = item.condition;
  document.getElementById('item-date').value = item.purchaseDate;
  document.getElementById('item-price').value = item.purchasePrice ?? '';
  document.getElementById('item-estimated-price').value = item.estimatedPrice ?? '';
  document.getElementById('item-notes').value = item.notes;
  addForm.querySelector('button[type="submit"]').textContent = 'Guardar cambios';
  // Desplazar al principio del formulario para una mejor UX
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Eliminar artículo
function deleteItem(id) {
  if (!confirm('¿Eliminar este artículo definitivamente?')) return;
  collection = collection.filter(item => item.id !== id);
  saveCollection();
  renderTable();
}

// Exportar colección en formato CSV
function exportCollection() {
  if (collection.length === 0) {
    alert('No hay artículos para exportar.');
    return;
  }
  const header = ['Nombre', 'Categoría', 'Estado', 'Fecha compra', 'Precio compra', 'Precio estimado', 'Notas'];
  const rows = collection.map(item => [
    item.name,
    item.category,
    item.condition,
    item.purchaseDate || '',
    item.purchasePrice != null ? item.purchasePrice.toFixed(2) : '',
    item.estimatedPrice != null ? item.estimatedPrice.toFixed(2) : '',
    item.notes || ''
  ]);
  const csvContent = [header, ...rows]
    .map(r => r.map(field => '"' + String(field).replace(/"/g, '""') + '"').join(','))
    .join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'coleccion-stranger-things.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Abrir búsqueda de precio en eBay en nueva pestaña
function openPriceSearch(name) {
  const query = encodeURIComponent(name + ' funko pop');
  const url = `https://www.ebay.es/sch/i.html?_nkw=${query}`;
  window.open(url, '_blank');
}

// Manejadores de eventos
addForm.addEventListener('submit', addOrUpdateItem);
searchInput.addEventListener('input', renderTable);
exportButton.addEventListener('click', exportCollection);
estimateButton.addEventListener('click', () => {
  const nameField = document.getElementById('item-name');
  if (!nameField.value.trim()) {
    alert('Introduce un nombre para buscar.');
    return;
  }
  openPriceSearch(nameField.value.trim());
});

// Funciones y eventos para el escáner de códigos
function startScan() {
  // Mostrar modal
  scannerModal.classList.remove('hidden');
  // Iniciar escáner solo si la biblioteca está disponible
  if (typeof Html5Qrcode === 'undefined') {
    alert('La biblioteca de escaneo no se ha cargado correctamente. Asegúrate de tener conexión a internet.');
    return;
  }
  html5QrCode = new Html5Qrcode('scanner');
  html5QrCode.start({ facingMode: 'environment' }, { fps: 10, qrbox: 250 }, onScanSuccess, onScanError)
    .catch(err => {
      console.error('No se pudo iniciar el escáner', err);
    });
}

function onScanSuccess(decodedText, decodedResult) {
  // Asignar el texto decodificado al nombre del artículo
  const nameField = document.getElementById('item-name');
  nameField.value = decodedText;
  stopScan();
}

function onScanError(errorMessage) {
  // Ignorar fallos de escaneo para evitar saturar la consola
  // console.warn('Scan error', errorMessage);
}

function stopScan() {
  if (html5QrCode) {
    html5QrCode.stop().then(() => {
      html5QrCode.clear();
      html5QrCode = null;
    }).catch(err => {
      console.error('Error al detener el escáner', err);
    });
  }
  scannerModal.classList.add('hidden');
}

// Eventos de los botones de escaneo
if (scanBtn) {
  scanBtn.addEventListener('click', startScan);
}
if (closeScannerBtn) {
  closeScannerBtn.addEventListener('click', stopScan);
}

// Inicialización
loadCollection();
renderTable();