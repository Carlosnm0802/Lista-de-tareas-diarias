// Estado: array de tareas
let tasks = [];

// Referencias DOM
const app = document.getElementById('app');
const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const taskList = document.getElementById('taskList');
const taskCounter = document.getElementById('taskCounter');
const clearCompletedBtn = document.getElementById('clearCompleted');

// Clave para localStorage
const STORAGE_KEY = 'daily_tasks_v1';

// Utilidades de almacenamiento
function saveTasks() {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadTasks() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		tasks = raw ? JSON.parse(raw) : [];
		if (!Array.isArray(tasks)) tasks = [];
	} catch (err) {
		console.error('Error cargando tareas', err);
		tasks = [];
	}
}

// Generadores de ID y modelos
function generateId() {
	return Date.now() + Math.floor(Math.random() * 1000);
}

function createTaskObject(text) {
	return {
		id: generateId(),
		text,
		completed: false,
		createdAt: new Date().toISOString()
	};
}

// CRUD
function addTask(text) {
	const trimmed = String(text || '').trim();
	if (!trimmed) return;
	const newTask = createTaskObject(trimmed);
	tasks.push(newTask);
	saveTasks();
	renderTasks();
	announce(`Tarea agregada: ${trimmed}`);
}

function deleteTask(id) {
	const before = tasks.length;
	tasks = tasks.filter(t => t.id !== id);
	if (tasks.length !== before) {
		saveTasks();
		renderTasks();
		announce('Tarea eliminada');
	}
}

function toggleTask(id) {
	const task = tasks.find(t => t.id === id);
	if (!task) return;
	task.completed = !task.completed;
	saveTasks();
	renderTasks();
}

function editTask(id, newText) {
	const task = tasks.find(t => t.id === id);
	if (!task) return;
	const trimmed = String(newText || '').trim();
	if (!trimmed) return; // ignorar ediciones vacías
	task.text = trimmed;
	saveTasks();
	renderTasks();
	announce('Tarea actualizada');
}

function clearCompletedTasks() {
	const hasCompleted = tasks.some(t => t.completed);
	if (!hasCompleted) return;
	tasks = tasks.filter(t => !t.completed);
	saveTasks();
	renderTasks();
	announce('Tareas completadas eliminadas');
}

function updateTaskCounter() {
	const total = tasks.length;
	const completed = tasks.filter(t => t.completed).length;
	const pending = total - completed;
	const parts = [];
	parts.push(`${total} ${total === 1 ? 'tarea' : 'tareas'}`);
	parts.push(`• ${pending} pendiente${pending === 1 ? '' : 's'}`);
	if (completed > 0) parts.push(`• ${completed} completada${completed === 1 ? '' : 's'}`);
	if (taskCounter) taskCounter.textContent = parts.join(' ');
}

// DOM
function renderTasks() {
	if (!taskList) return;
	// Limpiar lista
	while (taskList.firstChild) taskList.removeChild(taskList.firstChild);

	for (const task of tasks) {
		const li = document.createElement('li');
		li.className = 'task-item' + (task.completed ? ' task-item--completed' : '');
		li.dataset.id = String(task.id);

		const checkbox = document.createElement('input');
		checkbox.type = 'checkbox';
		checkbox.className = 'checkbox task-checkbox';
		checkbox.checked = task.completed;
		checkbox.setAttribute('aria-label', 'Marcar tarea completada');

		const textSpan = document.createElement('span');
		textSpan.className = 'task-text';
		textSpan.textContent = task.text;
		textSpan.title = 'Doble click para editar';

		const actions = document.createElement('div');
		actions.className = 'task-actions';

		const editBtn = document.createElement('button');
		editBtn.className = 'icon-btn';
		editBtn.type = 'button';
		editBtn.setAttribute('data-action', 'edit');
		editBtn.title = 'Editar';
		editBtn.textContent = '✏️';

		const deleteBtn = document.createElement('button');
		deleteBtn.className = 'icon-btn icon-btn--danger';
		deleteBtn.type = 'button';
		deleteBtn.setAttribute('data-action', 'delete');
		deleteBtn.title = 'Eliminar';
		deleteBtn.textContent = '🗑️';

		actions.appendChild(editBtn);
		actions.appendChild(deleteBtn);

		li.appendChild(checkbox);
		li.appendChild(textSpan);
		li.appendChild(actions);

		taskList.appendChild(li);
	}

	updateTaskCounter();
}

// Edición inline
function startInlineEdit(li, currentText) {
	const span = li.querySelector('.task-text');
	if (!span) return;
	const input = document.createElement('input');
	input.type = 'text';
	input.className = 'edit-input';
	input.value = currentText;
	span.replaceWith(input);
	input.focus();
	input.setSelectionRange(currentText.length, currentText.length);
}

function finishInlineEdit(li, commit) {
	const id = Number(li.dataset.id);
	const input = li.querySelector('input.edit-input');
	if (!input) return;
	const newText = input.value;
	const span = document.createElement('span');
	span.className = 'task-text';
	span.textContent = commit ? newText : (tasks.find(t => t.id === id)?.text || '');
	input.replaceWith(span);
	if (commit) editTask(id, newText);
}

// Anuncios accesibles
let liveRegion;
function ensureLiveRegion() {
	if (liveRegion) return liveRegion;
	liveRegion = document.createElement('div');
	liveRegion.setAttribute('aria-live', 'polite');
	liveRegion.setAttribute('aria-atomic', 'true');
	liveRegion.style.position = 'absolute';
	liveRegion.style.width = '1px';
	liveRegion.style.height = '1px';
	liveRegion.style.overflow = 'hidden';
	liveRegion.style.clip = 'rect(1px, 1px, 1px, 1px)';
	liveRegion.style.whiteSpace = 'nowrap';
	liveRegion.style.border = '0';
	document.body.appendChild(liveRegion);
	return liveRegion;
}

function announce(message) {
	const region = ensureLiveRegion();
	region.textContent = message;
}

// Delegación de eventos
if (taskList) {
	taskList.addEventListener('change', (e) => {
		const target = e.target;
		if (target && target.classList.contains('task-checkbox')) {
			const li = target.closest('li');
			if (!li) return;
			const id = Number(li.dataset.id);
			toggleTask(id);
		}
	});

	taskList.addEventListener('click', (e) => {
		const target = e.target;
		if (!(target instanceof HTMLElement)) return;
		const li = target.closest('li');
		if (!li) return;
		const action = target.getAttribute('data-action');
		if (action === 'delete') {
			// Animación de salida
			li.style.animation = 'item-exit .18s ease forwards';
			setTimeout(() => deleteTask(Number(li.dataset.id)), 160);
			return;
		}
		if (action === 'edit') {
			const currentText = li.querySelector('.task-text')?.textContent || '';
			startInlineEdit(li, currentText);
		}
	});

	taskList.addEventListener('dblclick', (e) => {
		const target = e.target;
		if (!(target instanceof HTMLElement)) return;
		if (target.classList.contains('task-text')) {
			const li = target.closest('li');
			if (!li) return;
			startInlineEdit(li, target.textContent || '');
		}
	});

	taskList.addEventListener('keydown', (e) => {
		const target = e.target;
		if (!(target instanceof HTMLInputElement)) return;
		if (!target.classList.contains('edit-input')) return;
		const li = target.closest('li');
		if (!li) return;
		if (e.key === 'Enter') {
			finishInlineEdit(li, true);
		}
		if (e.key === 'Escape') {
			finishInlineEdit(li, false);
		}
	});

	taskList.addEventListener('focusout', (e) => {
		const target = e.target;
		if (!(target instanceof HTMLInputElement)) return;
		if (!target.classList.contains('edit-input')) return;
		const li = target.closest('li');
		if (!li) return;
		// Confirmar al perder el foco
		finishInlineEdit(li, true);
	});
}

// Formulario
if (taskForm) {
	taskForm.addEventListener('submit', (e) => {
		e.preventDefault();
		addTask(taskInput.value);
		taskInput.value = '';
		taskInput.focus();
	});
}

if (addTaskBtn) {
	addTaskBtn.addEventListener('click', (e) => {
		// submit ya gestiona el flujo, este handler es opcional
	});
}

if (clearCompletedBtn) {
	clearCompletedBtn.addEventListener('click', () => {
		clearCompletedTasks();
	});
}

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
	loadTasks();
	renderTasks();
});


