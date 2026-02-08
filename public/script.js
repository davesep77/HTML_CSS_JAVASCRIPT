const API_URL = '/api';

// State
let currentUser = JSON.parse(localStorage.getItem('user'));
let token = localStorage.getItem('token');

// DOM Elements
const authLinks = document.getElementById('auth-links');
const userLinks = document.getElementById('user-links');
const welcomeMsg = document.getElementById('welcome-msg');
const logoutBtn = document.getElementById('logout-btn');
const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');
const authModal = document.getElementById('auth-modal');
const closeModal = document.querySelector('.close');
const loginFormContainer = document.getElementById('login-form-container');
const registerFormContainer = document.getElementById('register-form-container');
const switchToRegister = document.getElementById('switch-to-register');
const switchToLogin = document.getElementById('switch-to-login');
const adminPanel = document.getElementById('admin-panel');
const uploadForm = document.getElementById('upload-form');
const documentsList = document.getElementById('documents-list');
const categoryTabs = document.querySelectorAll('.category-tab');

// State - Extended
let currentCategory = 'all';

// Init
function init() {
    updateAuthUI();
    fetchDocuments();
    setupEventListeners();
}

function updateAuthUI() {
    if (currentUser && token) {
        authLinks.style.display = 'none';
        userLinks.style.display = 'flex';
        welcomeMsg.textContent = `Hi, ${currentUser.username}`;

        if (currentUser.isAdmin) {
            adminPanel.style.display = 'block';
        } else {
            adminPanel.style.display = 'none';
        }
    } else {
        authLinks.style.display = 'flex';
        userLinks.style.display = 'none';
        adminPanel.style.display = 'none';
    }
}

function setupEventListeners() {
    // Navigation & Modal
    loginBtn.addEventListener('click', (e) => { e.preventDefault(); openModal('login'); });
    registerBtn.addEventListener('click', (e) => { e.preventDefault(); openModal('register'); });
    logoutBtn.addEventListener('click', (e) => { e.preventDefault(); logout(); });
    closeModal.addEventListener('click', () => { authModal.style.display = 'none'; });
    window.addEventListener('click', (e) => { if (e.target == authModal) authModal.style.display = 'none'; });

    // Switch Forms
    switchToRegister.addEventListener('click', (e) => {
        e.preventDefault();
        loginFormContainer.style.display = 'none';
        registerFormContainer.style.display = 'block';
    });
    switchToLogin.addEventListener('click', (e) => {
        e.preventDefault();
        registerFormContainer.style.display = 'none';
        loginFormContainer.style.display = 'block';
    });

    // Category Tabs
    categoryTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Remove active class from all
            categoryTabs.forEach(t => t.classList.remove('active'));
            // Add active to current
            tab.classList.add('active');
            // Update state
            currentCategory = tab.dataset.category;
            fetchDocuments();
        });
    });

    // Forms
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    uploadForm.addEventListener('submit', handleUpload);
}

function openModal(type) {
    authModal.style.display = 'block';
    if (type === 'login') {
        loginFormContainer.style.display = 'block';
        registerFormContainer.style.display = 'none';
    } else {
        loginFormContainer.style.display = 'none';
        registerFormContainer.style.display = 'block';
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (res.ok) {
            loginSuccess(data);
        } else {
            alert(data.message || 'Login failed: ' + res.statusText);
        }
    } catch (err) {
        console.error(err);
        alert('Login failed: ' + err.message);
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('reg-username').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const isAdmin = document.getElementById('reg-admin').checked;

    try {
        const res = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password, isAdmin })
        });
        const data = await res.json();

        if (res.ok) {
            loginSuccess(data);
        } else {
            alert(data.message || 'Registration failed: ' + res.statusText);
        }
    } catch (err) {
        console.error(err);
        alert('Registration failed: ' + err.message);
    }
}

function loginSuccess(data) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data));
    token = data.token;
    currentUser = data;
    authModal.style.display = 'none';
    updateAuthUI();
    fetchDocuments(); // Refresh in case of view changes
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    token = null;
    currentUser = null;
    updateAuthUI();
    window.location.reload();
}

async function handleUpload(e) {
    e.preventDefault();
    const title = document.getElementById('doc-title').value;
    const description = document.getElementById('doc-desc').value;
    const file = document.getElementById('doc-file').files[0];

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('document', file);

    try {
        const res = await fetch(`${API_URL}/documents`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        if (res.ok) {
            alert('Document uploaded successfully');
            uploadForm.reset();
            fetchDocuments();
        } else {
            const data = await res.json();
            alert(data.message || 'Upload failed');
        }
    } catch (err) {
        console.error(err);
        alert('Upload failed');
    }
}

// Update fetchDocuments to use category
async function fetchDocuments() {
    try {
        const res = await fetch(`${API_URL}/documents?category=${currentCategory}`);
        const data = await res.json();

        documentsList.innerHTML = '';
        if (data.length === 0) {
            documentsList.innerHTML = '<p style="color: #aaa; grid-column: 1/-1; text-align: center;">No documents found for this category.</p>';
            return;
        }

        data.forEach(doc => {
            const card = document.createElement('div');
            card.className = 'doc-card';
            // Determine icon based on category
            let icon = '📄';
            if (doc.category === 'html') icon = '🌐';
            if (doc.category === 'css') icon = '🎨';
            if (doc.category === 'javascript') icon = '⚡';

            card.innerHTML = `
                <div style="font-size: 2rem; margin-bottom: 10px;">${icon}</div>
                <h3>${doc.title}</h3>
                <p>${doc.description || 'No description'}</p>
                <div style="margin-top: auto;">
                    <span class="badge">${doc.category}</span>
                    <a href="${doc.filePath}" class="download-link" target="_blank" download>Download PDF</a>
                </div>
            `;
            documentsList.appendChild(card);
        });
    } catch (err) {
        console.error(err);
        documentsList.innerHTML = '<p>Error loading documents.</p>';
    }
}

// Run
init();
