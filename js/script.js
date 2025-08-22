// DOM Elements
const taskForm = document.getElementById('addTaskForm');
const taskInput = document.getElementById('taskInput');
const taskDate = document.getElementById('taskDate');
const importantCheckbox = document.getElementById('importantTask');
const taskError = document.getElementById('taskError');
const dateError = document.getElementById('dateError');
const taskList = document.getElementById('taskList');
const tasksCount = document.getElementById('tasksCount');
const overdueCount = document.getElementById('overdueCount');
const emptyState = document.getElementById('emptyState');
const clearCompletedBtn = document.getElementById('clearCompleted');
const deleteAllBtn = document.getElementById('deleteAll');
const themeToggle = document.getElementById('themeToggle');
const filterAll = document.getElementById('filterAll');
const filterActive = document.getElementById('filterActive');
const filterCompleted = document.getElementById('filterCompleted');
const filterImportant = document.getElementById('filterImportant');
const filterToday = document.getElementById('filterToday');

let currentFilter = 'all';
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];

// Set minimum date to today
const today = new Date().toISOString().split('T')[0];
taskDate.min = today;

// Initialize
function init() {
    loadTasks();
    updateTasksCount();
    updateActionButtons();
    setupEventListeners();
    checkTheme();
    setupResponsiveFeatures();
}

// Setup responsive features
function setupResponsiveFeatures() {
    // Handle window resize
    window.addEventListener('resize', handleResize);
    handleResize();
}

function handleResize() {
    const isMobile = window.innerWidth < 640;
    
    // Adjust filter buttons for mobile
    if (isMobile) {
        filterImportant.classList.add('hidden');
    } else {
        filterImportant.classList.remove('hidden');
    }
    
    // Update button text for mobile
    if (isMobile) {
        deleteAllBtn.innerHTML = '<i class="fas fa-trash-alt mr-1 text-xs"></i>Delete All';
    } else {
        deleteAllBtn.innerHTML = '<i class="fas fa-trash-alt mr-2 text-xs"></i>Delete All Tasks';
    }
}

// Load tasks from localStorage
function loadTasks() {
    taskList.innerHTML = '';
    
    let filteredTasks = tasks.filter(task => {
        if (currentFilter === 'active') return !task.completed;
        if (currentFilter === 'completed') return task.completed;
        if (currentFilter === 'important') return task.important && !task.completed;
        if (currentFilter === 'today') {
            const today = new Date().toISOString().split('T')[0];
            return task.date === today && !task.completed;
        }
        return true; // 'all' filter
    });

    // Sort tasks: overdue first, then by date, then by importance
    filteredTasks.sort((a, b) => {
        // Completed tasks go to bottom
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        
        // Overdue tasks first
        const aIsOverdue = isOverdue(a.date) && !a.completed;
        const bIsOverdue = isOverdue(b.date) && !b.completed;
        if (aIsOverdue !== bIsOverdue) return aIsOverdue ? -1 : 1;
        
        // Then by date (earlier first)
        if (a.date !== b.date) return new Date(a.date) - new Date(b.date);
        
        // Then by importance (important first)
        if (a.important !== b.important) return a.important ? -1 : 1;
        
        // Then by creation time (newer first)
        return new Date(b.createdAt) - new Date(a.createdAt);
    });

    if (filteredTasks.length === 0) {
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';

    filteredTasks.forEach((task, index) => {
        const taskElement = createTaskElement(task, index);
        taskList.appendChild(taskElement);
    });
}

// Check if task is overdue
function isOverdue(date) {
    return new Date(date) < new Date() && date !== new Date().toISOString().split('T')[0];
}

// Create task element
function createTaskElement(task, index) {
    const isOverdueTask = isOverdue(task.date) && !task.completed;
    const isMobile = window.innerWidth < 640;
    
    const taskDiv = document.createElement('div');
    taskDiv.className = `todo-item flex items-center justify-between p-3 sm:p-4 border-b border-gray-100 dark:border-gray-700 last:border-b-0 ${task.important ? 'important-task' : ''} ${isOverdueTask ? 'overdue' : ''}`;
    taskDiv.dataset.index = index;

    const formattedDate = formatDate(task.date);
    const dateClass = isOverdueTask ? 'task-date text-red-500 font-medium' : 'task-date';

    taskDiv.innerHTML = `
        <div class="flex items-center flex-1">
            <label class="flex items-center cursor-pointer mr-2 sm:mr-3">
                <input type="checkbox" ${task.completed ? 'checked' : ''} 
                    class="hidden peer">
                <span class="checkmark w-4 h-4 sm:w-5 sm:h-5 border-2 rounded-full border-gray-300 dark:border-gray-600 peer-checked:border-blue-500 peer-checked:bg-blue-500 flex items-center justify-center text-white">
                    ${task.completed ? '<i class="fas fa-check text-xs"></i>' : ''}
                </span>
            </label>
            <div class="flex-1 min-w-0">
                <div class="${task.completed ? 'completed text-gray-500 dark:text-gray-400' : 'text-gray-800 dark:text-white'} text-sm sm:text-base break-words">
                    ${task.text}
                    ${task.important ? ' <span class="text-yellow-500"><i class="fas fa-star text-xs"></i></span>' : ''}
                </div>
                <div class="${dateClass} text-xs sm:text-sm mt-1">
                    <i class="far fa-calendar-alt mr-1"></i>${formattedDate}
                    ${isOverdueTask ? ' (Overdue)' : ''}
                </div>
            </div>
        </div>
        <div class="flex items-center gap-1 sm:gap-2 ml-2">
            <button class="edit-btn p-1 sm:p-2 text-gray-400 hover:text-blue-500 dark:hover:text-blue-400" aria-label="Edit task">
                <i class="fas fa-edit text-sm sm:text-base"></i>
            </button>
            <button class="delete-btn p-1 sm:p-2 text-gray-400 hover:text-red-500 dark:hover:text-red-400" aria-label="Delete task">
                <i class="fas fa-trash text-sm sm:text-base"></i>
            </button>
        </div>
    `;

    // Add event listeners
    const checkbox = taskDiv.querySelector('input[type="checkbox"]');
    const deleteBtn = taskDiv.querySelector('.delete-btn');
    const editBtn = taskDiv.querySelector('.edit-btn');

    checkbox.addEventListener('change', () => toggleTaskCompleted(index));
    deleteBtn.addEventListener('click', () => deleteTask(index));
    editBtn.addEventListener('click', () => editTask(index));

    return taskDiv;
}

// Format date to readable format
function formatDate(dateString) {
    const date = new Date(dateString);
    const isMobile = window.innerWidth < 640;
    
    if (isMobile) {
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        });
    }
    
    return date.toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Validate form
function validateForm() {
    let isValid = true;
    
    // Reset errors
    taskError.classList.add('hidden');
    dateError.classList.add('hidden');
    taskInput.classList.remove('error');
    taskDate.classList.remove('error');

    // Validate task input
    if (!taskInput.value.trim()) {
        taskError.classList.remove('hidden');
        taskInput.classList.add('error');
        isValid = false;
    }

    // Validate date
    if (!taskDate.value) {
        dateError.classList.remove('hidden');
        taskDate.classList.add('error');
        isValid = false;
    }

    return isValid;
}

// Add new task
function addTask(e) {
    e.preventDefault();
    
    if (!validateForm()) return;

    const newTask = {
        text: taskInput.value.trim(),
        date: taskDate.value,
        important: importantCheckbox.checked,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask);
    saveTasks();
    resetForm();
    loadTasks();
    updateTasksCount();
    updateActionButtons();
}

// Reset form
function resetForm() {
    taskInput.value = '';
    taskDate.value = '';
    importantCheckbox.checked = false;
    taskInput.classList.remove('error');
    taskDate.classList.remove('error');
    taskError.classList.add('hidden');
    dateError.classList.add('hidden');
}

// Toggle task completion
function toggleTaskCompleted(index) {
    const taskId = taskList.children[index].dataset.index;
    tasks[taskId].completed = !tasks[taskId].completed;
    saveTasks();
    loadTasks();
    updateTasksCount();
    updateActionButtons();
}

// Delete task
function deleteTask(index) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    const taskId = taskList.children[index].dataset.index;
    tasks.splice(taskId, 1);
    saveTasks();
    loadTasks();
    updateTasksCount();
    updateActionButtons();
}

// Delete all tasks
function deleteAllTasks() {
    if (tasks.length === 0) {
        alert('There are no tasks to delete.');
        return;
    }
    
    if (!confirm('⚠️ WARNING: This will delete ALL tasks permanently!\n\nAre you absolutely sure you want to delete all tasks?')) return;
    
    tasks = [];
    saveTasks();
    loadTasks();
    updateTasksCount();
    updateActionButtons();
    
    // Show confirmation message
    showNotification('All tasks have been deleted successfully.', 'success');
}

// Edit task
function editTask(index) {
    const taskId = taskList.children[index].dataset.index;
    const task = tasks[taskId];
    
    const newText = prompt('Edit your task:', task.text);
    if (newText !== null && newText.trim() !== '') {
        tasks[taskId].text = newText.trim();
        saveTasks();
        loadTasks();
    }
}

// Clear completed tasks
function clearCompletedTasks() {
    const completedTasks = tasks.filter(task => task.completed);
    
    if (completedTasks.length === 0) {
        alert('There are no completed tasks to clear.');
        return;
    }
    
    if (!confirm(`Are you sure you want to clear ${completedTasks.length} completed task${completedTasks.length === 1 ? '' : 's'}?`)) return;
    
    tasks = tasks.filter(task => !task.completed);
    saveTasks();
    loadTasks();
    updateTasksCount();
    updateActionButtons();
    
    // Show confirmation message
    showNotification(`Cleared ${completedTasks.length} completed task${completedTasks.length === 1 ? '' : 's'}.`, 'info');
}

// Filter tasks
function setFilter(filter) {
    currentFilter = filter;
    console.log('Setting filter to:', filter); // Debug log
    
    // Update active filter button
    const filterButtons = [filterAll, filterActive, filterCompleted, filterImportant, filterToday];
    filterButtons.forEach(btn => {
        btn.className = 'px-2 sm:px-3 py-1 rounded text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 text-xs sm:text-sm';
    });
    
    // Find the active filter button and update its style
    const activeFilterButton = document.getElementById(`filter${filter.charAt(0).toUpperCase() + filter.slice(1)}`);
    if (activeFilterButton) {
        activeFilterButton.className = 'px-2 sm:px-3 py-1 rounded bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 font-medium text-xs sm:text-sm';
    }
    
    // Reload tasks with the new filter
    loadTasks();
}

// Update tasks count
function updateTasksCount() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const active = total - completed;
    const overdue = tasks.filter(task => isOverdue(task.date) && !task.completed).length;
    
    tasksCount.textContent = `${active} active ${active === 1 ? 'task' : 'tasks'}`;
    
    if (overdue > 0) {
        overdueCount.classList.remove('hidden');
        overdueCount.textContent = `${overdue} overdue`;
    } else {
        overdueCount.classList.add('hidden');
    }
}

// Update action buttons visibility
function updateActionButtons() {
    const completedCount = tasks.filter(task => task.completed).length;
    const totalCount = tasks.length;
    
    // Update clear completed button
    if (completedCount > 0) {
        clearCompletedBtn.style.opacity = '1';
        clearCompletedBtn.textContent = `Clear completed (${completedCount})`;
    } else {
        clearCompletedBtn.style.opacity = '0';
    }
    
    // Update delete all button
    if (totalCount > 0) {
        deleteAllBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        deleteAllBtn.disabled = false;
    } else {
        deleteAllBtn.classList.add('opacity-50', 'cursor-not-allowed');
        deleteAllBtn.disabled = true;
    }
}

// Save tasks to localStorage
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type} fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg transform transition-all duration-300 translate-x-full opacity-0`;
    
    // Add icon based on type
    let icon = '';
    if (type === 'success') {
        icon = '<i class="fas fa-check-circle mr-2"></i>';
        notification.classList.add('bg-green-500', 'text-white');
    } else if (type === 'error') {
        icon = '<i class="fas fa-exclamation-circle mr-2"></i>';
        notification.classList.add('bg-red-500', 'text-white');
    } else {
        icon = '<i class="fas fa-info-circle mr-2"></i>';
        notification.classList.add('bg-blue-500', 'text-white');
    }
    
    notification.innerHTML = icon + message;
    
    // Add to document
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.classList.add('translate-x-0', 'opacity-100');
    }, 10);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.classList.remove('translate-x-0', 'opacity-100');
        setTimeout(() => {
            if (notification.parentNode) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Toggle theme
function toggleTheme() {
    const html = document.documentElement;
    const isDark = html.classList.contains('dark');
    
    if (isDark) {
        html.classList.remove('dark');
        localStorage.setItem('darkTheme', 'false');
        themeToggle.innerHTML = '<i class="fas fa-moon text-gray-600 text-sm"></i>';
    } else {
        html.classList.add('dark');
        localStorage.setItem('darkTheme', 'true');
        themeToggle.innerHTML = '<i class="fas fa-sun text-yellow-400 text-sm"></i>';
    }
}

// Check saved theme
function checkTheme() {
    const darkTheme = localStorage.getItem('darkTheme');
    const html = document.documentElement;
    
    if (darkTheme === 'true') {
        html.classList.add('dark');
        themeToggle.innerHTML = '<i class="fas fa-sun text-yellow-400 text-sm"></i>';
    } else {
        html.classList.remove('dark');
        themeToggle.innerHTML = '<i class="fas fa-moon text-gray-600 text-sm"></i>';
    }
}

// Setup event listeners
function setupEventListeners() {
    taskForm.addEventListener('submit', addTask);
    clearCompletedBtn.addEventListener('click', clearCompletedTasks);
    deleteAllBtn.addEventListener('click', deleteAllTasks);
    themeToggle.addEventListener('click', toggleTheme);
    
    // Filter event listeners - perbaiki ini
    filterAll.addEventListener('click', function(e) {
        e.preventDefault();
        setFilter('all');
    });
    
    filterActive.addEventListener('click', function(e) {
        e.preventDefault();
        setFilter('active');
    });
    
    filterCompleted.addEventListener('click', function(e) {
        e.preventDefault();
        setFilter('completed');
    });
    
    filterImportant.addEventListener('click', function(e) {
        e.preventDefault();
        setFilter('important');
    });
    
    filterToday.addEventListener('click', function(e) {
        e.preventDefault();
        setFilter('today');
    });
}

// Initialize the app
document.addEventListener('DOMContentLoaded', init);
