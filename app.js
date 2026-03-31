// app.js - Logic for SkillSeed SPA
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

// ============================================
// ⚠️ REPLACE THESE WITH YOUR REAL KEYS ⚠️
// ============================================

const firebaseConfig = {
    apiKey: "YOUR_FIREBASE_API_KEY",
    authDomain: "YOUR_FIREBASE_AUTH_DOMAIN",
    projectId: "YOUR_FIREBASE_PROJECT_ID",
    storageBucket: "YOUR_FIREBASE_STORAGE_BUCKET",
    messagingSenderId: "YOUR_FIREBASE_MESSAGING_ID",
    appId: "YOUR_FIREBASE_APP_ID"
};

const OPENAI_API_KEY = "YOUR_OPENAI_API_KEY"; // Starts with 'sk-...'

// ============================================

// Initialize Firebase if placeholders are replaced
let auth = null;
let provider = null;
try {
    if(firebaseConfig.apiKey !== "YOUR_FIREBASE_API_KEY") {
        const app = initializeApp(firebaseConfig);
        auth = getAuth(app);
        provider = new GoogleAuthProvider();
    }
} catch(e) {
    console.error("Firebase init failed:", e);
}

// Global State
let authState = {
    isLoggedIn: false,
    user: null,
    points: 0
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // We will still check local storage to persist points on reload for now
    const savedPoints = localStorage.getItem('skillseed_points');
    authState.points = savedPoints ? parseInt(savedPoints) : 0;
    
    // Check Real Firebase Auth State
    if(auth) {
        onAuthStateChanged(auth, (user) => {
            if (user) {
                authState.isLoggedIn = true;
                authState.user = user;
                updateUIForAuth();
                if(document.getElementById('dashboard').classList.contains('hidden') === false) {
                    navTo('dashboard');
                }
            } else {
                authState.isLoggedIn = false;
                authState.user = null;
                updateUIForAuth();
            }
        });
    } else {
        // Fallback simulate login state using local storage for now
        const isLogged = localStorage.getItem('skillseed_auth');
        if (isLogged === 'true') {
            authState.isLoggedIn = true;
            updateUIForAuth();
        }
    }

    if (!authState.isLoggedIn) {
        navTo('home');
    }

    // Setup navigation listeners
    document.querySelectorAll('.nav-item').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = e.target.getAttribute('data-target');
            if (target) navTo(target);
        });
    });

    // Setup forms
    if(document.getElementById('login-form')) {
        document.getElementById('login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            alert("Email login is tricky without a real database. Try the 'Sign In with Google' button!");
        });
    }

    if(document.getElementById('contact-form')) {
        document.getElementById('contact-form').addEventListener('submit', (e) => {
            e.preventDefault();
            alert('Thank you! Your message has been sent to our mentorship team.');
            e.target.reset();
        });
    }

    // Initial render of plant
    renderPlant();
});

// --- Routing ---
function navTo(pageId) {
    if (pageId === 'dashboard' && !authState.isLoggedIn) pageId = 'login';
    document.querySelectorAll('.page-section').forEach(sec => sec.classList.add('hidden'));
    const targetEl = document.getElementById(pageId);
    if (targetEl) targetEl.classList.remove('hidden');
    document.querySelectorAll('.nav-item').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-target') === pageId) link.classList.add('active');
    });
    if (pageId === 'dashboard') {
        renderPlant(); 
        updateDashboardStats();
    }
}

// --- Real Auth Logic ---
function handleGoogleLogin() {
    if(auth && provider) {
        signInWithPopup(auth, provider)
            .then((result) => {
                console.log("Logged in nicely: ", result.user);
                navTo('dashboard');
            }).catch((error) => {
                console.error("Login Error:", error);
                alert("Google Sign-in popup failed. Read the console logs or fix Firebase Keys!");
            });
    } else {
        alert("Firebase Config Keys are still placeholders! Opening simulated Dashboard for now.");
        authState.isLoggedIn = true;
        localStorage.setItem('skillseed_auth', 'true');
        navTo('dashboard');
    }
}

function logout() {
    if(auth) {
        signOut(auth).then(() => {
            navTo('home');
        }).catch(err => console.error(err));
    } else {
        authState.isLoggedIn = false;
        localStorage.removeItem('skillseed_auth');
        updateUIForAuth();
        navTo('home');
    }
}

function updateUIForAuth() {
    const authBtn = document.getElementById('nav-auth-btn');
    if (authState.isLoggedIn) {
        authBtn.innerText = 'Dashboard';
        authBtn.setAttribute('data-target', 'dashboard');
    } else {
        authBtn.innerText = 'Login';
        authBtn.setAttribute('data-target', 'login');
    }
}

// --- Gamification Logic ---
function earnPoints() {
    authState.points += 50;
    savePoints();
    updateDashboardStats();
    renderPlant();
}

function resetPoints() {
    authState.points = 0;
    savePoints();
    updateDashboardStats();
    renderPlant();
}

function savePoints() {
    localStorage.setItem('skillseed_points', authState.points.toString());
}

function updateDashboardStats() {
    document.getElementById('user-points').innerText = authState.points;
    let rank = "Seedling";
    if (authState.points >= 50) rank = "Sprout 🌱";
    if (authState.points >= 150) rank = "Young Plant 🌿";
    if (authState.points >= 300) rank = "Blooming Scholar 🌳";
    document.getElementById('user-rank').innerText = rank;
}

function renderPlant() {
    const visual = document.getElementById('plant-visual');
    const msg = document.getElementById('plant-message');
    if(!visual || !msg) return;

    let sprite = "🌰", stageClass = "stage-0", message = "Your journey begins! Complete sessions to nurture your seed.";
    if (authState.points >= 50) { sprite = "🌱"; stageClass = "stage-1"; message = "A small sprout! Your knowledge is taking root."; }
    if (authState.points >= 150) { sprite = "🌿"; stageClass = "stage-2"; message = "Growing steady! You are doing great in your mentorship."; }
    if (authState.points >= 300) { sprite = "🌳"; stageClass = "stage-3"; message = "Incredible! Your skills have blossomed beautifully."; }

    visual.innerHTML = `<div class="plant-sprite ${stageClass}">${sprite}</div>`;
    msg.innerText = message;
}

// --- Sub-Categories Logic ---
const subCategoriesData = {
    software: { title: 'Software Departments', items: [
        { icon: '🌐', title: 'Frontend Dev', desc: 'React, Vue, and modern Web UX.' },
        { icon: '⚙️', title: 'Backend Dev', desc: 'Node.js, Databases, and APIs.' },
        { icon: '🤖', title: 'Data Science', desc: 'AI, ML, and big data analysis.' },
        { icon: '🛡️', title: 'Cyber Security', desc: 'Ethical hacking and systems protection.' }
    ]},
    uiux: { title: 'UI/UX Departments', items: [
        { icon: '🔍', title: 'User Research', desc: 'Understanding user needs and behaviors.' },
        { icon: '🎨', title: 'Visual Design', desc: 'Color theory, typography, and layout.' },
        { icon: '✨', title: 'Interaction', desc: 'Prototyping and micro-animations.' }
    ]},
    marketing: { title: 'Marketing Departments', items: [
        { icon: '🚀', title: 'SEO Optimization', desc: 'Master search engine rankings.' },
        { icon: '📱', title: 'Social Media', desc: 'Community growth and engagement.' },
        { icon: '💵', title: 'Paid Ads', desc: 'PPC, Facebook Ads, and ROI optimization.' }
    ]}
};

function showSubCategories(categoryKey) {
    const data = subCategoriesData[categoryKey];
    if(!data) return;
    document.getElementById('subcat-title').innerText = data.title;
    const container = document.getElementById('subcat-container');
    container.innerHTML = '';
    data.items.forEach(item => {
        container.innerHTML += `<div class="glass-card"><div class="card-icon">${item.icon}</div><h3>${item.title}</h3><p>${item.desc}</p><button class="cta-button secondary mt-4 block" onclick="alert('Demo: Mentorship application coming soon!')">Apply as Mentee</button></div>`;
    });
    document.querySelectorAll('.page-section').forEach(sec => sec.classList.add('hidden'));
    document.getElementById('sub-categories').classList.remove('hidden');
}

// --- Real SeedBot (OpenAI) Logic ---
let isSeedbotOpen = false;
function toggleSeedbot() {
    isSeedbotOpen = !isSeedbotOpen;
    const chat = document.getElementById('seedbot-chat');
    if(isSeedbotOpen) chat.classList.remove('hidden'); else chat.classList.add('hidden');
}

function handleChatPress(e) { if(e.key === 'Enter') sendChatMessage(); }

async function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const msg = input.value.trim();
    if(!msg) return;

    addMessage(msg, 'user');
    input.value = '';

    if(OPENAI_API_KEY === "YOUR_OPENAI_API_KEY") {
        setTimeout(() => {
            addMessage("Hey! I'm sorry, but you haven't put your OpenAI API key into my code yet, so I cannot talk to my ChatGPT brain! Check the guide to see how to replace 'YOUR_OPENAI_API_KEY' in app.js.", "bot");
        }, 800);
        return;
    }

    addMessage("Thinking...", "bot-temp");

    try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: "gpt-3.5-turbo",
                messages: [
                    { role: "system", content: "You are SeedBot, a friendly and extremely concise assistant for a mentorship platform called SkillSeed. SkillSeed has a gamified plant feature where points grow a virtual plant. Keep your responses short and use emojis!" },
                    { role: "user", content: msg }
                ]
            })
        });

        const data = await response.json();
        
        // Remove temp bubble
        const tempMsgs = document.querySelectorAll('.bot-temp');
        tempMsgs.forEach(m => m.remove());

        if(data.error) {
            addMessage(`Error: ${data.error.message}`, 'bot');
        } else {
            addMessage(data.choices[0].message.content, 'bot');
        }
    } catch(err) {
        const tempMsgs = document.querySelectorAll('.bot-temp');
        tempMsgs.forEach(m => m.remove());
        addMessage(`Network error connecting to OpenAI! Check your console.`, 'bot');
        console.error(err);
    }
}

function addMessage(text, sender) {
    const container = document.getElementById('chat-messages');
    const msgDiv = document.createElement('div');
    msgDiv.className = sender === 'bot-temp' ? 'message bot bot-temp' : `message ${sender}`;
    msgDiv.innerHTML = `<p>${text}</p>`;
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
}

// Make functions globally available for inline HTML handlers!
window.navTo = navTo;
window.handleGoogleLogin = handleGoogleLogin;
window.logout = logout;
window.earnPoints = earnPoints;
window.resetPoints = resetPoints;
window.showSubCategories = showSubCategories;
window.toggleSeedbot = toggleSeedbot;
window.handleChatPress = handleChatPress;
window.sendChatMessage = sendChatMessage;
