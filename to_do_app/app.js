// --- Global State Variables ---
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
let selectedDate = new Date();
let currentCategory = ''; // Tracks the category selected on Page 2

// Data Structures
let allTaskLists = {}; // { 'YYYY-MM-DD': [{ text, time, completed, priority, dueDate }, ...] }
let categories = ['Fitness', 'Work', 'Food', 'School', 'Ideas', 'Personal']; // Default categories
let categoryTasks = {}; // { 'Fitness': [{ name, description, completed, timeCreated }, ...] }

// --- DOM Elements ---
const page1 = document.getElementById('page1-calendar-tasks');
const page2 = document.getElementById('page2-categories');
const page3 = document.getElementById('page3-category-tasks');

const form = document.getElementById('task-form');
const taskInput = document.getElementById('task-text-input');
const timeInput = document.getElementById('time-input'); // NEW
const prioritySelect = document.getElementById('priority-select');
const dueDateInput = document.getElementById('due-date-input');
const taskList = document.querySelector('.task-list');
const statsNumbers = document.getElementById('numbers');
const progressBar = document.getElementById('progress');
const currentListDateDisplay = document.getElementById('current-list-date');
const monthYearDisplay = document.getElementById('current-month-year');
const daysContainer = document.querySelector('.days-container');
const categoryGrid = document.querySelector('.category-grid');

// Page 3 Elements
const categoryTaskHeader = document.getElementById('category-task-header');
const categoryTaskList = document.getElementById('category-task-list');
const newTaskFormContainer = document.getElementById('new-task-form');
const newTaskNameInput = document.getElementById('new-task-name');
const newTaskDescriptionInput = document.getElementById('new-task-description');


// --- Page Navigation ---

function navigateTo(pageId) {
    document.querySelectorAll('.app-page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
}

// Event listeners for page buttons
document.getElementById('goto-categories').addEventListener('click', () => {
    renderCategories();
    navigateTo('page2-categories');
});

document.querySelectorAll('.back-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const targetId = e.target.dataset.target;
        navigateTo(targetId);
    });
});


// --- Data Persistence & Initialization ---

function loadData() {
    const data = localStorage.getItem('taskManagerData');
    const catData = localStorage.getItem('categoryTaskData');
    
    if (data) allTaskLists = JSON.parse(data);
    if (catData) categoryTasks = JSON.parse(catData);
}

function saveDailyTasks() {
    localStorage.setItem('taskManagerData', JSON.stringify(allTaskLists));
}

function saveCategoryTasks() {
    localStorage.setItem('categoryTaskData', JSON.stringify(categoryTasks));
}

// --- Daily Task Rendering & Management (Page 1) ---

function updateStats(tasks) {
    // (Keep the existing updateStats logic)
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(task => task.completed).length;
    statsNumbers.textContent = `${completedTasks} / ${totalTasks}`;

    let progressPercentage = 0;
    if (totalTasks > 0) {
        progressPercentage = (completedTasks / totalTasks) * 100;
    }
    progressBar.style.width = `${progressPercentage}%`;
}

function renderTasks(dateKey) {
    taskList.innerHTML = '';
    const tasks = allTaskLists[dateKey] || [];
    
    // Sort tasks by time (if time is available)
    tasks.sort((a, b) => (a.time || '') > (b.time || '') ? 1 : -1); 

    currentListDateDisplay.textContent = formatDisplayDate(selectedDate);

    // (Omitted createTaskElement and Calendar functions for brevity, assume they are updated)
    // IMPORTANT: The createTaskElement must be updated to handle the 'task.time' property.
    // Example inside createTaskElement: <span class="task-time">${task.time || ''}</span>
    
    if (tasks.length === 0) {
        const emptyMsg = document.createElement('li');
        emptyMsg.classList.add('empty-message');
        emptyMsg.textContent = `No tasks scheduled for ${formatDisplayDate(selectedDate).split(', ')[0]}.`;
        taskList.appendChild(emptyMsg);
    } else {
        tasks.forEach((task, index) => {
            const li = createTaskElementWithTime(task, index); // Using a renamed function
            taskList.appendChild(li);
        });
    }
    updateStats(tasks);
}

// Updated Task Element Creation (Includes Time)
function createTaskElementWithTime(task, index) {
    const li = document.createElement('li');
    li.classList.add(`priority-${task.priority.toLowerCase()}`);
    if (task.completed) li.classList.add('completed');
    
    li.innerHTML = `
        <div class="task-header-row">
            <span class="task-time">${task.time || ''}</span>
            <div class="task-actions">
                <button class="edit-btn" data-index="${index}" aria-label="Edit Task">&#9998;</button>
                <button class="delete-btn" data-index="${index}" aria-label="Delete Task">X</button>
            </div>
        </div>
        <div class="task-content">
            <span class="task-text">${task.text}</span>
            <div class="task-meta">
                <span class="priority-tag">${task.priority}</span>
                <span class="due-date-tag">${task.dueDate ? `Due: ${task.dueDate}` : ''}</span>
            </div>
        </div>
    `;

    // 1. Toggle Completion (Listeners need to be updated to use indices correctly)
    li.querySelector('.task-content').addEventListener('click', (e) => {
        if (!e.target.closest('.task-actions')) {
            const dateKey = formatDate(selectedDate);
            allTaskLists[dateKey][index].completed = !allTaskLists[dateKey][index].completed;
            li.classList.toggle('completed');
            saveDailyTasks();
            updateStats(allTaskLists[dateKey]);
            renderCalendar(currentMonth, currentYear);
        }
    });

    // 2. Delete Task
    li.querySelector('.delete-btn').addEventListener('click', () => {
        const dateKey = formatDate(selectedDate);
        allTaskLists[dateKey].splice(index, 1);
        saveDailyTasks();
        renderTasks(dateKey); // Re-render to update indices
        renderCalendar(currentMonth, currentYear);
    });

    // 3. Edit Task (Simplified for example)
    // (Implementation omitted for brevity, similar to previous version, update task text)
    
    return li;
}


// --- Category Management (Page 2) ---

function renderCategories() {
    categoryGrid.innerHTML = '';
    categories.forEach(cat => {
        const button = document.createElement('button');
        button.classList.add('category-btn');
        button.textContent = cat;
        button.addEventListener('click', () => {
            currentCategory = cat;
            renderCategoryTasks(cat);
            navigateTo('page3-category-tasks');
        });
        categoryGrid.appendChild(button);
    });
}


// --- Category Task List (Page 3) ---

function renderCategoryTasks(cat) {
    categoryTaskHeader.textContent = `${cat} Tasks`;
    categoryTaskList.innerHTML = '';
    newTaskFormContainer.style.display = 'none';

    const tasks = categoryTasks[cat] || [];

    if (tasks.length === 0) {
        const emptyMsg = document.createElement('li');
        emptyMsg.textContent = `No tasks set for ${cat} yet.`;
        categoryTaskList.appendChild(emptyMsg);
    } else {
        tasks.forEach((task, index) => {
            const li = document.createElement('li');
            li.classList.add('category-task-item');
            if (task.completed) li.classList.add('completed');
            
            li.innerHTML = `
                <div class="category-task-details">
                    <h4>${task.name}</h4>
                    <p class="description">${task.description}</p>
                    <p class="meta">Set on: ${new Date(task.timeCreated).toLocaleDateString()}</p>
                </div>
                <button class="delete-cat-task" data-index="${index}">X</button>
            `;
            
            // Toggle completion
            li.querySelector('h4').addEventListener('click', () => {
                categoryTasks[cat][index].completed = !categoryTasks[cat][index].completed;
                li.classList.toggle('completed');
                saveCategoryTasks();
            });

            // Delete task
            li.querySelector('.delete-cat-task').addEventListener('click', () => {
                categoryTasks[cat].splice(index, 1);
                saveCategoryTasks();
                renderCategoryTasks(cat); // Re-render list
            });

            categoryTaskList.appendChild(li);
        });
    }
}

// Show/Hide New Task Form
document.getElementById('show-new-task-form').addEventListener('click', () => {
    newTaskFormContainer.style.display = newTaskFormContainer.style.display === 'none' ? 'block' : 'none';
    if (newTaskFormContainer.style.display === 'block') {
        newTaskNameInput.focus();
    }
});

// Save New Category Task
document.getElementById('save-new-category-task').addEventListener('click', () => {
    const name = newTaskNameInput.value.trim();
    const description = newTaskDescriptionInput.value.trim();

    if (name) {
        if (!categoryTasks[currentCategory]) {
            categoryTasks[currentCategory] = [];
        }

        categoryTasks[currentCategory].push({
            name: name,
            description: description,
            completed: false,
            timeCreated: Date.now()
        });

        saveCategoryTasks();
        newTaskNameInput.value = '';
        newTaskDescriptionInput.value = '';
        newTaskFormContainer.style.display = 'none';
        renderCategoryTasks(currentCategory);
    }
});


// --- Initialization ---

function init() {
    loadData();
    // (Keep the formatDate, formatDisplayDate, renderCalendar functions from before)
    // Calendar functions must be included here to make the app work.
    // ... [Insert Calendar Functions Here] ...
    
    renderCalendar(currentMonth, currentYear);
    selectedDate = new Date(currentYear, currentMonth, new Date().getDate());
    renderTasks(formatDate(selectedDate));

    // Ensure initial categories exist in data structure
    categories.forEach(cat => {
        if (!categoryTasks[cat]) {
            categoryTasks[cat] = [];
        }
    });
}

init();

function renderCalendar(month, year) {
    // 1. Setup
    monthYearDisplay.textContent = `${MONTHS[month]} ${year}`;
    daysContainer.innerHTML = ''; // Clear previous days
    
    const firstDay = (new Date(year, month, 1)).getDay();
    const daysInMonth = (new Date(year, month + 1, 0)).getDate();
    const todayStr = formatDate(new Date());

    // 2. Fill in leading empty days
    for (let i = 0; i < firstDay; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.classList.add('day-cell', 'empty');
        daysContainer.appendChild(emptyCell);
    }

    // 3. Fill in actual days (The loop that was missing content!)
    for (let day = 1; day <= daysInMonth; day++) {
        // --- CRITICAL MISSING CODE START ---
        
        const date = new Date(year, month, day);
        const dateKey = formatDate(date);
        
        // 1. CREATE the date cell element
        const cell = document.createElement('div');
        cell.classList.add('day-cell');
        
        // 2. SET the text content (the date number)
        cell.textContent = day; 
        
        // 3. Set data attribute and apply styling classes
        cell.dataset.date = dateKey;

        if (dateKey === todayStr) {
            cell.classList.add('today');
        }
        if (dateKey === formatDate(selectedDate)) {
            cell.classList.add('selected');
        }
        if (allTaskLists[dateKey] && allTaskLists[dateKey].length > 0) {
            cell.classList.add('has-tasks');
        }

        // 4. Attach Event Listener (so you can click the date)
        cell.addEventListener('click', () => {
            document.querySelectorAll('.day-cell').forEach(c => c.classList.remove('selected'));
            selectedDate = date;
            cell.classList.add('selected');
            renderTasks(dateKey);
        });

        // --- CRITICAL MISSING CODE END ---
        
        // 5. Append the fully created cell to the container
        daysContainer.appendChild(cell); 
    }
}
    // ... rest of the function ...

// --- Daily Task Form Submission (Updated with Time) ---
form.addEventListener('submit', (e) => {
    e.preventDefault();

    const taskText = taskInput.value.trim();
    const priority = prioritySelect.value;
    const dueDate = dueDateInput.value;
    const taskTime = timeInput.value; // NEW TIME CAPTURE

    if (taskText !== '') {
        const dateKey = formatDate(selectedDate);
        
        if (!allTaskLists[dateKey]) {
            allTaskLists[dateKey] = [];
        }

        const newTask = {
            text: taskText,
            time: taskTime, // Saved
            completed: false,
            priority: priority,
            dueDate: dueDate 
        };
        
        allTaskLists[dateKey].push(newTask);
        saveDailyTasks();
        
        taskInput.value = '';
        timeInput.value = ''; // Clear time input
        dueDateInput.value = '';
        prioritySelect.value = 'Medium';
        
        renderTasks(dateKey);
        renderCalendar(currentMonth, currentYear);
    }
});