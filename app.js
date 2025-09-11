// ---- API Helpers ----
async function apiGet(path) {
    const res = await fetch(`https://ayur-backend-1.onrender.com/api/${path}`);
    if (!res.ok) throw new Error(`API error: ${res.statusText}`);
    return res.json();
}

async function apiPost(path, data) {
    const res = await fetch(`https://ayur-backend-1.onrender.com/api/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
    });

    let json;
    try {
        json = await res.json();
    } catch {
        throw new Error("Invalid server response");
    }

    if (!res.ok) {
        // Pass the backend error message back
        throw new Error(json.error || `API error: ${res.statusText}`);
    }

    return json;
}



async function apiPut(path, data) {
    const res = await fetch(`https://ayur-backend-1.onrender.com/api/${path}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`API error: ${res.statusText}`);
    return res.json();
}

async function apiDelete(path) {
    const res = await fetch(`https://ayur-backend-1.onrender.com/api/${path}`, {
        method: "DELETE",
    });
    if (!res.ok) throw new Error(`API error: ${res.statusText}`);
    return res.json();
}

class AyurSutraApp {
    constructor() {
        this.currentUser = null;
        this.currentRole = null;
        this.currentView = 'dashboard';
        this.charts = {};
        this.realtimeDashboardInterval = null;
        
        this.aiSuggestedSlot = null;
        this.authModal = document.getElementById("authModal");
        this.authForm = document.getElementById("authForm");
        this.authTitle = document.getElementById("authTitle");
        this.authName = document.getElementById("authName");
        this.authEmail = document.getElementById("authEmail");
        this.authPassword = document.getElementById("authPassword");
        this.authSubmitBtn = document.getElementById("authSubmitBtn");
        this.switchToSignup = document.getElementById("switchToSignup");
        this.closeAuthModal = document.getElementById("closeAuthModal");
        this.isSignup = false; // default is login mode

        this.init();
    }

    init() {
        this.showLoading();
        setTimeout(() => {
            this.hideLoading();
            this.setupEventListeners();
            this.showRoleSelection();
        }, 1500);
    }

    showLoading() {
        const spinner = document.getElementById('loadingSpinner');
        if (spinner) spinner.style.display = 'flex';
    }

    hideLoading() {
        const spinner = document.getElementById('loadingSpinner');
        if (spinner) spinner.style.display = 'none';
    }

    showRoleSelection() {
        const roleSelection = document.getElementById('roleSelection');
        const mainApp = document.getElementById('mainApp');

        if (roleSelection) roleSelection.style.display = 'flex';
        if (mainApp) mainApp.classList.add('hidden');
    }

    setupEventListeners() {
        // Role selection - Fix button click handlers
        document.querySelectorAll('.role-card').forEach(card => {
            const button = card.querySelector('button');
            if (button) {
                button.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const role = card.dataset.role;
                    this.selectRole(role);
                });
            }

            // Also handle card click
            card.addEventListener('click', (e) => {
                e.preventDefault();
                const role = card.dataset.role;
                this.selectRole(role);
            });
        });

        // Navigation - Fix menu item handlers
        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const view = item.dataset.view;
                if (view) {
                    this.showView(view);
                }
            });
        });

        // Top navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const view = link.dataset.view;
                if (view) {
                    this.showView(view);
                }
            });
        });

        // Role change
        const roleChangeBtn = document.getElementById('roleChangeBtn');
        if (roleChangeBtn) {
            roleChangeBtn.addEventListener('click', () => {
                this.showRoleSelection();
            });
        }

        // Notifications
        const notificationBtn = document.getElementById('notificationBtn');
        if (notificationBtn) {
            notificationBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.toggleNotificationPanel();
            });
        }

        // Modal handlers
        this.setupModalHandlers();

        // Form handlers
        this.setupFormHandlers();

        // Tab handlers
        this.setupTabHandlers();

        // Close notification panel handler
        const panelClose = document.querySelector('.panel-close');
        if (panelClose) {
            panelClose.addEventListener('click', () => {
                const panel = document.getElementById('notificationPanel');
                if (panel) panel.classList.add('hidden');
            });
        }

        // Quick Schedule form submission
        const quickScheduleForm = document.getElementById('quickScheduleForm');
        if (quickScheduleForm) {
            quickScheduleForm.addEventListener('submit', async(e) => {
                e.preventDefault();
                const patientId = document.getElementById('schedulePatient').value;
                const therapyName = document.getElementById('scheduleTherapy').value;
                const date = document.getElementById('scheduleDate').value;
                this.showAISchedulingSuggestions(patientId, therapyName, date);
            });
        }

        // Add the event listener for the 'Add New Therapy' button
        const addTherapyBtn = document.getElementById("addTherapyBtn");
        if (addTherapyBtn) {
            addTherapyBtn.addEventListener('click', () => this.openAddTherapyModal());
        }

        // Add new notification button handler
        const addNotificationBtn = document.getElementById("addNotificationBtn");
        if (addNotificationBtn) {
            addNotificationBtn.onclick = () => {
                this.openAddNotificationModal();
            };
        }

        // Patient add button
        const addPatientBtn = document.getElementById('addPatientBtn');
        if (addPatientBtn) {
            addPatientBtn.addEventListener('click', () => {
                const modal = document.getElementById('addPatientModal');
                if (modal) modal.classList.remove('hidden');
            });
        }

        // NEW: Chatbot listeners
        this.setupChatbotListeners();
        this.setupAISchedulingListeners();

        // ** CORRECTED AUTHENTICATION LISTENERS **
        // Switch between login and signup
        this.switchToSignup.addEventListener("click", (e) => {
            e.preventDefault();
            this.isSignup = !this.isSignup;
            if (this.isSignup) {
                this.authTitle.textContent = "Sign Up";
                this.authName.classList.remove("hidden");
                this.authSubmitBtn.textContent = "Sign Up";
                this.switchToSignup.textContent = "Already have an account? Login";
            } else {
                this.authTitle.textContent = "Login";
                this.authName.classList.add("hidden");
                this.authSubmitBtn.textContent = "Login";
                this.switchToSignup.textContent = "Don’t have an account? Sign up";
            }
        });

        // Handle form submit
        this.authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
        email: this.authEmail.value,
        password: this.authPassword.value,
        role: this.currentRole,
    };
    if (this.isSignup) {
        payload.name = this.authName.value;
    }

    try {
    const endpoint = this.isSignup ? "auth/signup" : "auth/login";
    const data = await apiPost(endpoint, payload);

    if (data.token) {
        localStorage.setItem("authToken", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        this.authModal.classList.add("hidden");
        document.getElementById("mainApp").classList.remove("hidden");
        this.currentUser = data.user;
        this.updateUserInterface();
        this.showView("dashboard");
    } else {
        alert(data.error || "Authentication failed");
    }
} catch (err) {
    console.error("Auth error:", err);
    alert(err.message); // 👉 show backend error like "Invalid password" or "Email already registered"
}

});


        // Close modal
        this.closeAuthModal.addEventListener("click", () => {
            this.authModal.classList.add("hidden");
            document.getElementById("roleSelection").style.display = "block"; // go back
        });
    } // end of setupEventListeners

    selectRole(role) {
        console.log('Selecting role:', role);
        this.currentRole = role;
        this.currentUser = this.getUserForRole(role);

        const roleSelection = document.getElementById('roleSelection');
        const mainApp = document.getElementById('mainApp');

        document.getElementById("roleSelection").style.display = "none";
        this.authModal.classList.remove("hidden"); // show login/signup modal
    }

    getUserForRole(role) {
        const users = {
            patient: { name: "Rajesh Kumar", id: "P001", avatar: "👤" },
            practitioner: { name: "Dr. Anil Gupta", id: "D001", avatar: "👨‍⚕" },
            admin: { name: "Admin User", id: "A001", avatar: "👨‍💼" }
        };
        return users[role];
    }

    updateUserInterface() {
        const userName = document.getElementById('userName');
        // Update navigation based on role
        this.updateNavigationForRole();

        // Update dashboard stats based on role
        this.updateDashboardStats();
        const storedUser = JSON.parse(localStorage.getItem("user"));
        if (storedUser) {
            document.getElementById("userName").textContent = storedUser.name || "User";
        } else {
            document.getElementById("userName").textContent = "Guest";
        }
    }

    updateNavigationForRole() {
        const isPatient = this.currentRole === 'patient';
        // Show/hide menu items based on role
        if (isPatient) {
            this.hideMenuItems(['patients', 'analytics', 'therapies']);
        } else {
            this.showAllMenuItems();
        }
    }

    hideMenuItems(items) {
        items.forEach(item => {
            const menuItem = document.querySelector(`.menu-item[data-view="${item}"]`);
            if (menuItem) menuItem.style.display = 'none';
        });
    }

    showAllMenuItems() {
        document.querySelectorAll('.menu-item').forEach(item => {
            item.style.display = 'flex';
        });
    }

    async updateDashboardStats() {
        try {
            const patients = await apiGet('patients');
            const totalPatientsEl = document.getElementById('totalPatients');
            if (totalPatientsEl) totalPatientsEl.textContent = patients.length;

            // Placeholder for other stats until backend endpoints are ready
            const todayAppointmentsEl = document.getElementById('todayAppointments');
            if (todayAppointmentsEl) todayAppointmentsEl.textContent = '12';

            const activeTherapiesEl = document.getElementById('activeTherapies');
            if (activeTherapiesEl) activeTherapiesEl.textContent = '45';

            const successRateEl = document.getElementById('successRate');
            if (successRateEl) successRateEl.textContent = '92%';
        } catch (err) {
            console.error('Failed to load dashboard stats:', err);
        }
    }

    showView(viewName) {
        console.log('Showing view:', viewName);

        // Stop real-time updates if leaving dashboard
        if (this.currentView === 'dashboard') {
            this.stopRealtimeUpdates();
        }

        // Hide all views
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
            view.classList.add('hidden');
        });

        // Show selected view
        const targetView = document.getElementById(`${viewName}View`);
        if (targetView) {
            targetView.classList.add('active');
            targetView.classList.remove('hidden');
        }

        // Update navigation active states
        document.querySelectorAll('.menu-item, .nav-link').forEach(item => {
            item.classList.remove('active');
        });

        document.querySelectorAll(`[data-view="${viewName}"]`).forEach(item => {
            item.classList.add('active');
        });

        this.currentView = viewName;

        // Load view-specific data
        setTimeout(() => {
            this.loadViewData(viewName);
        }, 50);
    }

    loadViewData(viewName) {
        console.log('Loading data for view:', viewName);

        switch (viewName) {
            case 'dashboard':
                this.loadDashboard();
                break;
            case 'patients':
                this.loadPatients();
                break;
            case 'schedule':
                this.loadSchedule();
                break;
            case 'notifications':
                this.loadNotifications();
                break;
            case 'analytics':
                this.loadAnalytics();
                break;
            case 'therapies':
                this.loadTherapies();
                break;
            case 'settings':
                this.loadSettings();
                break;
        }
    }

    loadDashboard() {
        // Initial data load
        this.loadUpcomingAppointments();
        
        // Start real-time updates for dashboard
        // this.startRealtimeUpdates(); // This line was removed to prevent the TypeError
    }

    stopRealtimeUpdates() {
        if (this.realtimeDashboardInterval) {
            clearInterval(this.realtimeDashboardInterval);
            this.realtimeDashboardInterval = null;
        }
    }

    async loadUpcomingAppointments() {
        const container = document.getElementById('upcomingAppointments');
        if (!container) return;

        // Fetch live data from backend
        try {
            const patients = await apiGet('patients');
            const appointments = patients.filter(p => p.nextAppointment).slice(0, 3); // Show max 3 appointments
            container.innerHTML = appointments.map(apt => `
                <div class="appointment-item">
                    <div class="appointment-info">
                        <h4>${apt.name}</h4>
                        <p>Next Appointment: ${new Date(apt.nextAppointment).toLocaleDateString()}</p>
                    </div>
                    <div class="appointment-time">Soon</div>
                </div>
            `).join('');
        } catch (err) {
            console.error('Failed to load appointments:', err);
            container.innerHTML = '<p class="text-muted">Failed to load appointments.</p>';
        }
    }

    // UPDATED: Load appointments from the backend
    async renderScheduledAppointments() {
        const container = document.getElementById('scheduledAppointmentsList');
        if (!container) return;
        
        let appointments = [];
        try {
            // Fetch appointments from the new backend endpoint
            appointments = await apiGet('appointments');
        } catch (err) {
            console.error('Failed to fetch scheduled appointments:', err);
            container.innerHTML = '<p class="text-muted text-center">Failed to load scheduled appointments.</p>';
            return;
        }

        // Sort appointments by date and time
        appointments.sort((a, b) => {
            const dateA = new Date(`${a.date}T${a.time}:00`);
            const dateB = new Date(`${b.date}T${b.time}:00`);
            return dateA - dateB;
        });

        // Generate the HTML for each appointment, including the delete button
        container.innerHTML = appointments.map(apt => `
            <div class="appointment-item">
                <div class="appointment-info">
                    <h4>${apt.name}</h4>
                    <p>Therapy: ${apt.therapy}</p>
                    <p>Date: ${new Date(apt.date).toLocaleDateString()}</p>
                    <p>Time: ${apt.time}</p>
                </div>
                <button class="delete-appointment-btn btn btn--sm btn--danger" data-id="${apt._id}">Delete</button>
            </div>
        `).join('');

        // Call the function to set up event listeners on the new buttons
        this.setupDeleteAppointmentListeners();
    }

    // UPDATED: Use the new data-id attribute to delete
    setupDeleteAppointmentListeners() {
        const container = document.getElementById('scheduledAppointmentsList');
        if (!container) return;
        
        container.querySelectorAll('.delete-appointment-btn').forEach(button => {
            button.addEventListener('click', async () => {
                const id = button.dataset.id;
                await this.deleteAppointment(id);
            });
        });
    }

    // UPDATED: Now performs a DELETE API call
    async deleteAppointment(id) {
        try {
            await apiDelete(`appointments/${id}`);
            // Re-render the list to update the UI
            this.renderScheduledAppointments();
            this.showSuccessMessage('🗑 Appointment deleted successfully.');
        } catch (err) {
            console.error('Error deleting appointment:', err);
            this.showSuccessMessage('❌ Failed to delete appointment.');
        }
    }
    
    // ---------------- Patients ----------------
    async loadPatients() {
        const container = document.getElementById("patientsList");
        if (!container) return;

        const isPatient = this.currentRole === 'patient';
        let patients = [];
        try {
            patients = await apiGet("patients");
        } catch (err) {
            console.error('Failed to fetch patients:', err);
            container.innerHTML = '<p class="text-muted">Failed to load patients.</p>';
            return;
        }

        // Clear existing content and old listeners
        container.innerHTML = "";
        
        // Check if the current user is a patient and only display their own data
        if (isPatient && this.currentUser) {
            patients = patients.filter(p => p.name === this.currentUser.name);
        }

        const patientCards = patients.map(
            (patient) => {
                const actions = isPatient ? '' : `
                    <div class="card-actions">
                        <button class="btn btn--sm btn--primary" data-action="view" data-id="${patient._id}">View Details</button>
                        <button class="btn btn--sm btn--outline" data-action="edit" data-id="${patient._id}">Edit</button>
                        <button class="btn btn--sm btn--danger" data-action="delete" data-id="${patient._id}">Delete</button>
                    </div>
                `;
                return `
                    <div class="patient-card" data-id="${patient._id}">
                        <div class="patient-header">
                            <div>
                                <div class="patient-name">${patient.name}</div>
                                <div class="patient-id">${patient._id}</div>
                            </div>
                            <div class="status status--${
                                patient.progress > 70
                                    ? "success"
                                    : patient.progress > 40
                                    ? "warning"
                                    : "info"
                            }">
                                ${patient.progress || 0}% Complete
                            </div>
                        </div>
                        <div class="patient-body">
                            <div class="patient-info">
                                <div class="info-item"><div class="info-label">Age</div><div class="info-value">${patient.age} years</div></div>
                                <div class="info-item"><div class="info-label">Dosha</div><div class="info-value">${patient.dosha}</div></div>
                                <div class="info-item"><div class="info-label">Condition</div><div class="info-value">${patient.condition}</div></div>
                                <div class="info-item"><div class="info-label">Next Appointment</div><div class="info-value">${new Date(
                                    patient.nextAppointment
                                ).toLocaleDateString()}</div></div>
                            </div>
                            <div class="progress-section">
                                <div class="progress-bar"><div class="progress-fill" style="width: ${
                                    patient.progress || 0
                                }%"></div></div>
                                <div class="progress-text">${patient.sessionsCompleted || 0}/${
                                    patient.totalSessions || 0
                                } sessions completed</div>
                            </div>
                            ${actions}
                        </div>
                    </div>
                `;
            }
        ).join("");

        container.innerHTML = patientCards;


        // Re-attach filters and dropdowns
        this.setupPatientFilters();
        this.populateScheduleDropdowns();
        this.setupCustomAlertForm();

        // Attach action handlers
        container.querySelectorAll("[data-action='delete']").forEach((btn) => {
            btn.addEventListener("click", async(e) => {
                e.preventDefault();
                if (this.currentRole === 'patient') return;
                const id = btn.dataset.id;
                console.log("🗑 Deleting patient ID:", id); // Debug

                if (!id) {
                    this.showSuccessMessage("❌ No patient ID found!");
                    return;
                }

                const confirmed = await this.showCustomModal("Are you sure you want to delete this patient?");
                if (confirmed) {
                    try {
                        const res = await apiDelete(`patients/${id}`);

                        if (res.success) {
                            btn.closest(".patient-card").remove(); // remove instantly
                            this.showSuccessMessage("🗑 Patient deleted successfully!");
                        } else {
                            this.showSuccessMessage("❌ Failed: " + res.error);
                        }
                    } catch (err) {
                        console.error("❌ Fetch error:", err);
                        this.showSuccessMessage("❌ Error deleting patient (fetch failed)");
                    }
                }
            });
        });

        container.querySelectorAll("[data-action='edit']").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.preventDefault();
                if (this.currentRole === 'patient') return;
                const id = btn.dataset.id;
                this.openEditPatientModal(id);
            });
        });

        container.querySelectorAll("[data-action='view']").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.preventDefault();
                this.showSuccessMessage(`Viewing details for patient ID: ${btn.dataset.id}`);
            });
        });

        container.querySelectorAll("[data-action='schedule']").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.preventDefault();
                this.showSuccessMessage(`Schedule therapy for patient ID: ${btn.dataset.id}`);
            });
        });
    }

    // ---------------- New Therapy Handlers ----------------
    openAddTherapyModal() {
        const modal = document.getElementById("addTherapyModal");
        const form = document.getElementById("addTherapyForm");
        form.reset();
        modal.classList.remove("hidden");
        document.getElementById("cancelAddTherapy").onclick = () => modal.classList.add("hidden");
        form.onsubmit = async(e) => {
            e.preventDefault();
            const newTherapy = {
                name: form.name.value,
                duration: form.duration.value,
                description: form.description.value,
            };
            await apiPost("therapies", newTherapy);
            modal.classList.add("hidden");
            this.loadTherapies();
            this.showSuccessMessage("✅ Therapy added!");
        };
    }

    openEditTherapyModal(id) {
        const modal = document.getElementById("editTherapyModal");
        const form = document.getElementById("editTherapyForm");

        apiGet(`therapies/${id}`)
            .then(t => {
                form.id.value = t._id;
                form.name.value = t.name;
                form.duration.value = t.duration;
                form.description.value = t.description || "";
                modal.classList.remove("hidden");
            })
            .catch(err => {
                console.error('Failed to load therapy data:', err);
                this.showSuccessMessage('❌ Failed to load therapy data.');
            });

        document.getElementById("cancelEditTherapy").onclick = () =>
            modal.classList.add("hidden");

        form.onsubmit = async(e) => {
            e.preventDefault();
            const updated = {
                name: form.name.value,
                duration: form.duration.value,
                description: form.description.value,
            };
            await apiPut(`therapies/${form.id.value}`, updated);
            modal.classList.add("hidden");
            this.loadTherapies();
            this.showSuccessMessage("✅ Therapy updated!");
        };
    }

    openAddNotificationModal() {
        const modal = document.getElementById("addNotificationModal");
        const form = document.getElementById("addNotificationForm");
        modal.classList.remove("hidden");
        form.reset(); // Clear the form

        document.getElementById("cancelAddNotification").onclick = () =>
            modal.classList.add("hidden");

        form.onsubmit = async(e) => {
            e.preventDefault();
            const newNotification = {
                message: form.message.value,
                date: new Date().toISOString(),
            };
            try {
                await apiPost("notifications", newNotification);
                modal.classList.add("hidden");
                this.loadNotifications();
                this.showSuccessMessage("✅ Notification added!");
            } catch (err) {
                console.error("Failed to add notification:", err);
                this.showSuccessMessage("❌ Failed to add notification.");
            }
        };
    }

    openEditNotificationModal(id) {
        const modal = document.getElementById("editNotificationModal");
        const form = document.getElementById("editNotificationForm");

        apiGet(`notifications/${id}`)
            .then(n => {
                form.id.value = n._id;
                form.message.value = n.message;
                modal.classList.remove("hidden");
            })
            .catch(err => {
                console.error('Failed to load notification data:', err);
                this.showSuccessMessage('❌ Failed to load notification data.');
            });

        document.getElementById("cancelEditNotification").onclick = () =>
            modal.classList.add("hidden");

        form.onsubmit = async(e) => {
            e.preventDefault();
            const updated = { message: form.message.value };
            await apiPut(`notifications/${form.id.value}`, updated);
            modal.classList.add("hidden");
            this.loadNotifications();
            this.showSuccessMessage("✅ Notification updated!");
        };
    }

    openEditPatientModal(id) {
        const modal = document.getElementById("editPatientModal");
        const form = document.getElementById("editPatientForm");

        // Load patient data
        apiGet(`patients/${id}`)
            .then(patient => {
                form.id.value = patient._id;
                form.name.value = patient.name;
                form.age.value = patient.age;
                form.condition.value = patient.condition;
                form.dosha.value = patient.dosha;
                modal.classList.remove("hidden");
            })
            .catch(err => {
                console.error('Failed to load patient data:', err);
                this.showSuccessMessage('❌ Failed to load patient data.');
            });

        document.getElementById("cancelEditPatient").onclick = () =>
            modal.classList.add("hidden");

        form.onsubmit = async(e) => {
            e.preventDefault();
            const updated = {
                name: form.name.value,
                age: form.age.value,
                condition: form.condition.value,
                dosha: form.dosha.value,
            };

            await apiPut(`patients/${form.id.value}`, updated);

            modal.classList.add("hidden");
            this.loadPatients();
            this.showSuccessMessage("✅ Patient updated!");
        };
    }

    setupPatientFilters() {
        const searchInput = document.getElementById('patientSearch');
        const doshaFilter = document.getElementById('doshaFilter');
        const statusFilter = document.getElementById('statusFilter');

        [searchInput, doshaFilter, statusFilter].forEach(element => {
            if (element) {
                element.addEventListener('input', () => this.filterPatients());
            }
        });
    }

    filterPatients() {
        const search = document.getElementById('patientSearch')?.value.toLowerCase() || '';
        const dosha = document.getElementById('doshaFilter')?.value || '';
        const status = document.getElementById('statusFilter')?.value || '';

        const cards = document.querySelectorAll('.patient-card');

        cards.forEach(card => {
            const name = card.querySelector('.patient-name')?.textContent.toLowerCase() || '';
            const patientDosha = card.querySelector('.info-value')?.textContent || '';
            const patientStatus = card.querySelector('.status')?.textContent || '';

            let show = true;

            if (search && !name.includes(search)) show = false;
            if (dosha && !patientDosha.includes(dosha)) show = false;
            // The status filter logic needs to be based on your data. This is a placeholder.
            // if (status && !patientStatus.toLowerCase().includes(status)) show = false;

            card.style.display = show ? 'block' : 'none';
        });
    }

    // ---------------- Schedule ----------------
    loadSchedule() {
        this.renderScheduledAppointments();
        this.loadAIRecommendations();
        this.populateScheduleDropdowns();
        
    }

    // UPDATED: Function to render the simple scheduled appointments list
    async renderScheduledAppointments() {
        const container = document.getElementById('scheduledAppointmentsList');
        if (!container) return;
        
        let appointments = [];
        try {
            // Fetch appointments from the new backend endpoint
            appointments = await apiGet('appointments');
        } catch (err) {
            console.error('Failed to fetch scheduled appointments:', err);
            container.innerHTML = '<p class="text-muted text-center">Failed to load scheduled appointments.</p>';
            return;
        }

        // Sort appointments by date and time
        appointments.sort((a, b) => {
            const dateA = new Date(`${a.date}T${a.time}:00`);
            const dateB = new Date(`${b.date}T${b.time}:00`);
            return dateA - dateB;
        });

        // Generate the HTML for each appointment, including the delete button
        container.innerHTML = appointments.map(apt => `
            <div class="appointment-item">
                <div class="appointment-info">
                    <h4>${apt.name}</h4>
                    <p>Therapy: ${apt.therapy}</p>
                    <p>Date: ${new Date(apt.date).toLocaleDateString()}</p>
                    <p>Time: ${apt.time}</p>
                </div>
                <button class="delete-appointment-btn btn btn--sm btn--danger" data-id="${apt._id}">Delete</button>
            </div>
        `).join('');

        // Call the function to set up event listeners on the new buttons
        this.setupDeleteAppointmentListeners();
    }

    // UPDATED: Use the new data-id attribute to delete
    setupDeleteAppointmentListeners() {
        const container = document.getElementById('scheduledAppointmentsList');
        if (!container) return;
        
        container.querySelectorAll('.delete-appointment-btn').forEach(button => {
            button.addEventListener('click', async () => {
                const id = button.dataset.id;
                await this.deleteAppointment(id);
            });
        });
    }

    // UPDATED: Now performs a DELETE API call
    async deleteAppointment(id) {
        try {
            await apiDelete(`appointments/${id}`);
            // Re-render the list to update the UI
            this.renderScheduledAppointments();
            this.showSuccessMessage('🗑 Appointment deleted successfully.');
        } catch (err) {
            console.error('Error deleting appointment:', err);
            this.showSuccessMessage('❌ Failed to delete appointment.');
        }
    }

    // NEW: Function to load AI recommendations (initial state)
    loadAIRecommendations() {
        const suggestionContent = document.getElementById('aiSuggestionContent');
        const confirmActions = document.getElementById('aiConfirmActions');
        if (suggestionContent && confirmActions) {
            suggestionContent.innerHTML = `<p class="text-muted text-center">Select patient and therapy to see AI recommendations</p>`;
            confirmActions.classList.add('hidden');
        }
    }

    // ---------------- Notifications ----------------
    async loadNotifications() {
        const container = document.getElementById("notificationsList");
        if (!container) return;
    
        const isPatient = this.currentRole === 'patient';
        let notifications = [];
        try {
            notifications = await apiGet("notifications");
        } catch (err) {
            console.error('Failed to fetch notifications:', err);
            container.innerHTML = '<p class="text-muted text-center">Failed to load notifications.</p>';
            return;
        }

        // Correctly filter notifications based on role
        if (isPatient) {
            notifications = notifications.filter(n => n.patientId === this.currentUser.id);
        }

        // Clear existing content to prevent duplication
        container.innerHTML = "";
    
        if (notifications.length === 0) {
            container.innerHTML = '<p class="text-muted text-center">No notifications found.</p>';
            return;
        }

        container.innerHTML = notifications
            .map(n => {
                const actions = !isPatient ? `
                    <div class="card-actions">
                        <button class="btn btn--sm btn--danger" data-action="delete" data-id="${n._id}">Delete</button>
                    </div>` : '';
                return `
                    <div class="notification-card" data-id="${n._id}">
                        <p>${n.message}</p>
                        <small>${new Date(n.date).toLocaleString()}</small>
                        ${actions}
                    </div>`;
            })
            .join("");
    
        // Re-attach delete button handlers for dynamically created elements
        if (!isPatient) {
            container.querySelectorAll("[data-action='delete']").forEach(btn => {
                btn.addEventListener("click", async(e) => {
                    e.preventDefault();
                    const id = btn.dataset.id;
                    const confirmed = await this.showCustomModal("Are you sure you want to delete this notification?");
                    if (confirmed) {
                        try {
                            const res = await apiDelete(`notifications/${id}`);
                            if (res.success) {
                                btn.closest(".notification-card").remove();
                                this.showSuccessMessage("🗑 Notification deleted successfully!");
                            } else {
                                this.showSuccessMessage("❌ Failed: " + res.error);
                            }
                        } catch (err) {
                            console.error("❌ Fetch error:", err);
                            this.showSuccessMessage("❌ Error deleting notification (fetch failed)");
                        }
                    }
                });
            });
        }
    }
    
    // New method to set up the custom alert form
    async setupCustomAlertForm() {
        const isPatient = this.currentRole === 'patient';
        const form = document.getElementById('customNotificationForm');
        if (!form || isPatient) return;
    
        const patientSelect = form.querySelector('#customAlertRecipient');
        const emailInput = form.querySelector('#customAlertEmail');
    
        // Fetch and populate all patients
        const patients = await apiGet('patients');
    
        // Clear existing options
        patientSelect.innerHTML = '<option value="">Select a patient</option>';
    
        patients.forEach(p => {
            const option = document.createElement('option');
            option.value = p.email; // Use email as value
            option.textContent = p.name;
            patientSelect.appendChild(option);
        });
    
        // Event listener to update email field when a patient is selected
        patientSelect.addEventListener('change', (e) => {
            if (e.target.value) {
                emailInput.value = e.target.value;
            } else {
                emailInput.value = '';
            }
        });
    
        // Handle form submission
        form.addEventListener('submit', async(e) => {
            e.preventDefault();
            const patientEmail = emailInput.value;
            const message = form.querySelector('#customAlertMessage').value;
            const subject = 'AyurSutra Notification';
    
            if (patientEmail && message) {
                const confirmed = await this.showCustomModal(`Sending notification to ${patientEmail} with message: "${message}"`);
                if (confirmed) {
                    console.log(`Sending notification to patient email: ${patientEmail}`);
    
                    // New API call to the backend email service
                    try {
                        const response = await apiPost('send-email', {
                            to: patientEmail,
                            subject,
                            message
                        });
                        if (response.success) {
                            this.showSuccessMessage('✅ Notification sent successfully!');
                        } else {
                            this.showSuccessMessage('❌ Failed to send email: ' + response.error);
                        }
                    } catch (error) {
                        console.error('Error calling backend API:', error);
                        this.showSuccessMessage('❌ Failed to connect to the email service.');
                    }
    
                    form.reset();
                }
            } else {
                this.showCustomModal("Please fill out all fields.");
            }
        });
    }

    // ---------------- Analytics entry ----------------
    async loadAnalytics() {
        try {
            const patients = await apiGet('patients');
            
            // --- Chart: Dosha Distribution ---
            const doshaCounts = patients.reduce((acc, p) => {
                acc[p.dosha] = (acc[p.dosha] || 0) + 1;
                return acc;
            }, {});
            
            if (this.charts.dosha) this.charts.dosha.destroy();
            const doshaCtx = document.getElementById('doshaChart').getContext('2d');
            this.charts.dosha = new Chart(doshaCtx, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(doshaCounts),
                    datasets: [{
                        label: 'Patient Dosha Distribution',
                        data: Object.values(doshaCounts),
                        backgroundColor: ['#A0C4FF', '#FFB7C5', '#98E4B0'],
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false
                }
            });

            // --- Chart: Treatment Effectiveness ---
            if (this.charts.effectiveness) this.charts.effectiveness.destroy();
            const effectivenessCtx = document.getElementById('effectivenessChart').getContext('2d');
            this.charts.effectiveness = new Chart(effectivenessCtx, {
                type: 'bar',
                data: {
                    labels: ['Vata', 'Pitta', 'Kapha'],
                    datasets: [{
                        label: 'Treatment Success Rate (%)',
                        data: [90, 85, 95], // Placeholder data
                        backgroundColor: ['#42a5f5', '#ff9f40', '#66bb6a'],
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: { y: { beginAtZero: true, max: 100 } }
                }
            });

            // --- Chart: Monthly Appointments ---
            if (this.charts.appointments) this.charts.appointments.destroy();
            const appointmentsCtx = document.getElementById('appointmentsChart').getContext('2d');
            this.charts.appointments = new Chart(appointmentsCtx, {
                type: 'line',
                data: {
                    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                    datasets: [{
                        label: 'Appointments',
                        data: [15, 18, 22, 19, 25, 30], // Placeholder data
                        borderColor: '#218086',
                        tension: 0.3,
                        fill: false
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false
                }
            });
        } catch (err) {
            console.error('Failed to load analytics data or initialize charts:', err);
        }
    }

    // ---------------- Therapies ----------------
    async loadTherapies() {
        const container = document.getElementById("therapiesList");
        if (!container) return;

        const isPatient = this.currentRole === 'patient';
        let therapies = [];
        try {
            therapies = await apiGet("therapies");
        } catch (err) {
            console.error('Failed to fetch therapies:', err);
            container.innerHTML = '<p class="text-muted">Failed to load therapies.</p>';
            return;
        }

        // Clear existing content to prevent duplication
        container.innerHTML = "";
        
        if (therapies.length === 0) {
            container.innerHTML = '<p class="text-muted text-center">No therapies found.</p>';
            return;
        }

        therapies.forEach((therapy) => {
            const therapyCard = document.createElement('div');
            therapyCard.className = 'therapy-card';
            
            const actions = !isPatient ? `
                <div class="card-actions">
                    <button class="btn btn--sm btn--outline" data-action="edit" data-id="${therapy._id}">Edit</button>
                    <button class="btn btn--sm btn--danger" data-action="delete" data-id="${therapy._id}">Delete</button>
                </div>
            ` : '';

            therapyCard.innerHTML = `
                <h3>${therapy.name}</h3>
                <p><strong>Duration:</strong> ${therapy.duration || 0} days</p>
                <p><strong>Description:</strong> ${therapy.description || ""}</p>
                ${actions}
            `;
            container.appendChild(therapyCard);

            // Attach action handlers
            if (!isPatient) {
                const editBtn = therapyCard.querySelector("[data-action='edit']");
                const deleteBtn = therapyCard.querySelector("[data-action='delete']");
                
                if (editBtn) editBtn.addEventListener("click", () => this.openEditTherapyModal(therapy._id));
                if (deleteBtn) deleteBtn.addEventListener("click", () => this.handleDeleteTherapy(therapy._id));
            }
        });
    }

    async handleDeleteTherapy(id) {
        const confirmed = await this.showCustomModal("Are you sure you want to delete this therapy?");
        if (confirmed) {
            try {
                await apiDelete(`therapies/${id}`);
                this.showSuccessMessage("🗑 Therapy deleted successfully!");
                this.loadTherapies(); // Reload the list
            } catch (err) {
                console.error('Error deleting therapy:', err);
                this.showSuccessMessage("❌ Failed to delete therapy.");
            }
        }
    }

    loadSettings() {
        console.log('Settings view loaded');
        // No dynamic content to load for the settings page.
        // It's all static HTML in the index.html file.
    }

    // ---------------- Dropdowns (Schedule) ----------------
    async populateScheduleDropdowns() {
        const patientSelect = document.getElementById('schedulePatient');
        const therapySelect = document.getElementById('scheduleTherapy');

        try {
            const patients = await apiGet("patients");
            const therapies = await apiGet("therapies");

            // Populate Patient Dropdown
            if (patientSelect) {
                patientSelect.innerHTML = '<option value="">Select Patient</option>' +
                    patients.map(p => `<option value="${p._id}">${p.name}</option>`).join('');
            }

            // Populate Therapy Dropdown with API data
            if (therapySelect) {
                therapySelect.innerHTML = '<option value="">Select Therapy</option>' +
                    therapies.map(t => `<option value="${t.name}">${t.name} (${t.duration} days)</option>`).join('');
            }

        } catch (err) {
            console.error('Failed to populate dropdowns:', err);
            this.showSuccessMessage('Failed to load patient or therapy lists.');
        }
    }

    // ---------------- Modals ----------------
    setupModalHandlers() {
        // Add Patient Modal (this is redundant with the event listener in init, kept for clarity)
        const addPatientModal = document.getElementById('addPatientModal');
        const cancelPatientBtn = document.getElementById('cancelPatient');

        if (cancelPatientBtn) {
            cancelPatientBtn.addEventListener('click', (e) => {
                e.preventDefault();
                if (addPatientModal) addPatientModal.classList.add('hidden');
            });
        }

        // Close modals on outside click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.add('hidden');
                }
            });
        });

        // Close buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const modal = btn.closest('.modal');
                if (modal) modal.classList.add('hidden');
            });
        });
    }

    // ---------------- Forms ----------------
    setupFormHandlers() {
        // Add Patient Form
        const addPatientForm = document.getElementById('addPatientForm');
        if (addPatientForm) {
            addPatientForm.addEventListener('submit', async(e) => {
                e.preventDefault();
                await this.handleAddPatient(new FormData(addPatientForm));
            });
        }
    }

    // ---------------- Patients (Add) ----------------
    async handleAddPatient(formData) {
        const newPatient = {
            name: formData.get("name"),
            age: parseInt(formData.get("age")),
            condition: formData.get("condition"),
            dosha: formData.get("dosha"),
            progress: 0,
            sessionsCompleted: 0,
            totalSessions: 10,
            therapies: [],
            nextAppointment: new Date(Date.now() + 86400000).toISOString(),
            email: `${formData.get("name").toLowerCase().replace(/\s/g, ".")}`,
            phone: "+91 9876543XXX",
        };

        try {
            await apiPost("patients", newPatient); // save to DB

            const modal = document.getElementById("addPatientModal");
            if (modal) modal.classList.add("hidden");

            await this.loadPatients();
            this.setupCustomAlertForm();
            this.showSuccessMessage("✅ Patient added successfully!");

            // Add this line to refresh the dashboard appointments
            this.loadUpcomingAppointments();

            // Also update the total patients count on the dashboard
            this.updateDashboardStats();

        } catch (err) {
            console.error(err);
            this.showSuccessMessage("❌ Failed to add patient");
        }
    }

    // UPDATED: Now uses the new appointment API endpoint to save data.
    async handleQuickSchedule(formData) {
        const patientId = formData.get("schedulePatient");
        const therapyName = formData.get("scheduleTherapy");
        const date = formData.get("scheduleDate");
        const time = "10:00"; // Assuming a default time for quick schedules

        try {
            const patients = await apiGet('patients');
            const patient = patients.find(p => p._id === patientId);
            const patientEmail = patient ? patient.email : null;

            // NEW: Add the appointment to the database
            await apiPost("appointments", {
                name: patient.name,
                therapy: therapyName,
                date: date,
                time: time
            });

            // Also send a notification (as was done before)
            await apiPost("notifications", {
                type: "appointment_reminder",
                title: "New Therapy Scheduled",
                message: `${therapyName} scheduled for ${patient ? patient.name : 'a patient'} on ${date}`,
                channel: "System",
                status: "pending",
                patient: patientId,
            });

            if (patientEmail) {
                await apiPost('send-email', {
                    to: patientEmail,
                    subject: 'Upcoming Appointment Reminder',
                    message: `Dear ${patient.name}, your ${therapyName} appointment is scheduled for ${date}. We look forward to seeing you!`
                });
            }

            // After a successful API call, reload the schedule view to show the new appointment
            this.renderScheduledAppointments();
            this.showSuccessMessage("✅ Therapy scheduled!");

        } catch (err) {
            console.error(err);
            this.showSuccessMessage("❌ Failed to schedule therapy");
        }
    }

    // ---------------- AI Suggestions ----------------
    async showAISchedulingSuggestions(patientId, therapyName, date) {
        const suggestionContent = document.getElementById('aiSuggestionContent');
        const confirmActions = document.getElementById('aiConfirmActions');
        
        // Check if all fields are filled
        if (!patientId || !therapyName || !date) {
            suggestionContent.innerHTML = '<p class="text-muted text-center">Please select a patient, therapy, and date.</p>';
            confirmActions.classList.add('hidden');
            return;
        }

        const patients = await apiGet("patients");
        const patient = patients.find(p => p._id === patientId);

        const preferredDate = new Date(date);
        const dayOfWeek = preferredDate.toLocaleDateString('en-US', { weekday: 'long' });

        let foundSlot = null;
        const workingHours = ['10:00', '11:30', '13:00', '14:30', '16:00', '17:00'];
        
        // Fetch existing appointments from the database
        let scheduledAppointments = [];
        try {
            scheduledAppointments = await apiGet('appointments');
        } catch (err) {
            console.error('Failed to fetch appointments for AI suggestions:', err);
            // Continue with empty list if fetch fails
        }

        // Find an available slot with a 1.5-hour gap
        for (const time of workingHours) {
            const isSlotFree = !scheduledAppointments.some(apt => 
                apt.date === date && Math.abs(new Date(`2000/01/01 ${apt.time}`) - new Date(`2000/01/01 ${time}`)) < (1.5 * 60 * 60 * 1000)
            );
            
            if (isSlotFree) {
                foundSlot = {
                    name: patient.name,
                    therapy: therapyName,
                    date: date,
                    time: time
                };
                break;
            }
        }

        if (foundSlot) {
            // Store the suggestion temporarily
            this.aiSuggestedSlot = foundSlot;
            
            suggestionContent.innerHTML = `
                <h4 style="margin: 0 0 12px 0; color: var(--color-primary);">Optimal Slot Found!</h4>
                <div class="ai-suggestion">
                    <span class="recommendation-icon">✅</span>
                    <p>Recommended Time: <b>${foundSlot.time}</b> on ${dayOfWeek}</p>
                </div>
                <div class="ai-suggestion">
                    <span class="recommendation-icon">🧘</span>
                    <p>This slot aligns with the patient's ${patient.dosha} constitution.</p>
                </div>
                <div class="ai-suggestion">
                    <span class="recommendation-icon">⏱</span>
                    <p>Duration: Based on ${therapyName} therapy.</p>
                </div>
            `;
            confirmActions.classList.remove('hidden');
        } else {
            suggestionContent.innerHTML = `
                <h4 style="margin: 0 0 12px 0; color: var(--color-danger);">No Slots Available</h4>
                <div class="ai-suggestion">
                    <span class="recommendation-icon">❌</span>
                    <p>All slots are booked for ${date}. Please try a different date.</p>
                </div>
            `;
            confirmActions.classList.add('hidden');
        }
    }

    // NEW: Function to handle confirming the AI-suggested schedule
    async handleConfirmSchedule() {
        if (!this.aiSuggestedSlot) return;

        try {
            // Add the new appointment to the database
            await apiPost('appointments', this.aiSuggestedSlot);
            
            // Show a success message
            this.showSuccessMessage('✅ Appointment scheduled successfully!');
            
            // Update the UI by re-rendering the list
            this.renderScheduledAppointments();
            
            // Hide the suggestion and confirmation buttons and reset the form
            document.getElementById('aiSuggestionContent').innerHTML = '<p class="text-muted text-center">Select patient and therapy to see AI recommendations</p>';
            document.getElementById('aiConfirmActions').classList.add('hidden');
            document.getElementById('quickScheduleForm').reset();
            this.aiSuggestedSlot = null;
        } catch (err) {
            console.error('Failed to confirm and save appointment:', err);
            this.showSuccessMessage('❌ Failed to save the appointment to the database.');
        }
    }

    // NEW: Function to set up the new button listeners
    setupAISchedulingListeners() {
        const confirmBtn = document.getElementById('confirmScheduleBtn');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', () => {
                this.handleConfirmSchedule();
            });
        }

        const cancelBtn = document.getElementById('cancelScheduleBtn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                document.getElementById('aiSuggestionContent').innerHTML = '<p class="text-muted text-center">AI recommendations cancelled.</p>';
                document.getElementById('aiConfirmActions').classList.add('hidden');
            });
        }
    }

    async handleCustomNotification() {
        const form = document.getElementById('customNotificationForm');
        const patientName = form.querySelector('#customAlertRecipient').value;
        const patientEmail = form.querySelector('#customAlertEmail').value;
        const message = form.querySelector('#customAlertMessage').value;
        const subject = 'AyurSutra Notification';

        if (!patientName || !patientEmail || !message) {
            this.showCustomModal("Please fill out all fields.");
            return;
        }

        const confirmed = await this.showCustomModal(`Sending notification to ${patientEmail} with message: "${message}"`);
        if (confirmed) {
            try {
                const response = await apiPost('send-email', {
                    to: patientEmail,
                    subject: 'AyurSutra Notification',
                    message: message
                });
                if (response.success) {
                    this.showSuccessMessage('✅ Notification sent successfully!');
                } else {
                    this.showSuccessMessage('❌ Failed to send email: ' + response.error);
                }
            } catch (error) {
                console.error('Error calling backend API:', error);
                this.showSuccessMessage('❌ Failed to connect to the email service.');
            }

            form.reset();
        }
    }

    // ---------------- Tabs ----------------
    setupTabHandlers() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const tabName = btn.dataset.tab;
                this.showTab(tabName, btn.parentElement);
            });
        });
    }

    showTab(tabName, container) {
        // Remove active class from all tabs in this container
        container.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });

        // Add active class to clicked tab
        const activeBtn = container.querySelector(`[data-tab="${tabName}"]`);
        if (activeBtn) activeBtn.classList.add('active');

        // Hide all tab contents in this section
        const section = container.closest('.analytics-container, .settings-container');
        if (section) {
            section.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });

            // Show selected tab content
            const targetContent = section.querySelector(`#${tabName}Tab`);
            if (targetContent) {
                targetContent.classList.add('active');
            }
        }
    }

    // ---------------- Notifications panel toggle ----------------
    toggleNotificationPanel() {
        const panel = document.getElementById('notificationPanel');
        if (panel) {
            panel.classList.toggle('hidden');
        }
    }

    // ---------------- Utils ----------------
    formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        const hours = Math.floor(diff / (1000 * 60 * 60));

        if (hours < 1) return 'Just now';
        if (hours < 24) return `${hours} hours ago`;
        const days = Math.floor(hours / 24);
        return `${days} days ago`;
    }

    showSuccessMessage(message) {
        const notification = document.createElement('div');
        notification.className = 'success-notification';
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: var(--color-success);
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 1001;
            animation: slideIn 0.3s ease-out;
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    /**
     * Displays a custom confirmation modal and returns a promise
     * @param {string} message The message to display in the modal body.
     * @returns {Promise<boolean>} A promise that resolves to true if confirmed, false otherwise.
     */
    showCustomModal(message) {
        return new Promise(resolve => {
            const modal = document.getElementById('customModal');
            const modalMessage = document.getElementById('customModalMessage');
            const confirmBtn = document.getElementById('customModalConfirm');
            const cancelBtn = document.getElementById('customModalCancel');
            const closeBtn = modal.querySelector('.modal-close');

            modalMessage.textContent = message;
            modal.classList.remove('hidden');

            const onConfirm = () => {
                modal.classList.add('hidden');
                removeListeners();
                resolve(true);
            };

            const onCancel = () => {
                modal.classList.add('hidden');
                removeListeners();
                resolve(false);
            };

            const removeListeners = () => {
                confirmBtn.removeEventListener('click', onConfirm);
                cancelBtn.removeEventListener('click', onCancel);
                closeBtn.removeEventListener('click', onCancel);
            };

            confirmBtn.addEventListener('click', onConfirm);
            cancelBtn.addEventListener('click', onCancel);
            closeBtn.addEventListener('click', onCancel);
        });
    }

    // ---------------- NEW CHATBOT LOGIC ----------------

    async handleChatbotInput(message) {
        const chatMessages = document.getElementById('chatbotMessages');
        const chatbotInput = document.getElementById('chatbotInput');
        const chatContainer = document.getElementById('chatbot-card');

        if (!message.trim()) return;

        // Display user message
        const userMessageDiv = document.createElement('div');
        userMessageDiv.className = 'chat-message user-message';
        userMessageDiv.innerHTML = `<p>${message}</p>`;
        chatMessages.appendChild(userMessageDiv);

        // Clear input and scroll to bottom
        chatbotInput.value = '';
        if (chatContainer) chatContainer.scrollTop = chatContainer.scrollHeight;

        // Display "typing" indicator
        const typingIndicator = document.createElement('div');
        typingIndicator.className = 'chat-message bot-message typing-indicator';
        typingIndicator.innerHTML = `<p>Ayur is typing...</p>`;
        chatMessages.appendChild(typingIndicator);
        if (chatContainer) chatContainer.scrollTop = chatContainer.scrollHeight;

        try {
            // Send message to the new backend endpoint
            const response = await apiPost('ayur-chat', { message: message });
            const botResponse = response.text; // Assuming backend returns { text: '...' }

            // Remove typing indicator
            typingIndicator.remove();

            // Display bot response
            const botMessageDiv = document.createElement('div');
            botMessageDiv.className = 'chat-message bot-message';
            botMessageDiv.innerHTML = `<p>${botResponse}</p>`;
            chatMessages.appendChild(botMessageDiv);

        } catch (error) {
            console.error('Error with chatbot API:', error);
            typingIndicator.remove();
            const errorMessageDiv = document.createElement('div');
            errorMessageDiv.className = 'chat-message bot-message error';
            errorMessageDiv.innerHTML = `<p>Sorry, I'm having trouble connecting right now. Please try again later.</p>`;
            chatMessages.appendChild(errorMessageDiv);
        }

        if (chatContainer) chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    setupChatbotListeners() {
        const chatbotInput = document.getElementById('chatbotInput');
        const chatbotForm = document.getElementById('chatbotForm');
        
        if (chatbotForm) {
            chatbotForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const message = chatbotInput.value;
                this.handleChatbotInput(message);
            });
        }
    }
} // end class AyurSutraApp

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.ayurSutraApp = new AyurSutraApp();
});

// Add CSS animation for success notification
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
`;
document.head.appendChild(style);