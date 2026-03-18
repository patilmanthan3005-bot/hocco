// =============================================
// HOCCO INCIDENT SYSTEM - CLEAN & THEMED app.js
// Part 1/4 - Init, Dashboard, LoadPage
// =============================================

let currentUser = JSON.parse(sessionStorage.getItem('loggedUser'));
if (!currentUser) window.location.href = "index.html";

// ==================== INIT DATA ====================
function initData() {
  const defaultMasters = {
    applications: ["DMS","FFR","Hocco App","Pushcart App","D365","GSB","Vendor Portal","Approval Portal","Others","DMS&COMS","Phab","DMS Thotaka","MKT","DF"],
    givenBy: ["Self","Abhishek Panchal","Mehul Mehta","Harsh Chovatiya","Mr. Narious Das","Mr. Vipul Shah","Mr. Somesh Jha","Mr. Kamal Desai"],
    incidentTypes: ["Configuration Setup","Data Management Issue","Training","others","link","Error","Bug","Meeting"],
    receivedModes: ["Whatsapp Call","Whatsapp massage","call","massage","Meeting","zoom","Email","self"],
    priorities: ["High","Low"],
    receivedBy: ["Abhishek Panchal","Mehul Mehta","Harsh Chovatiya","Mr. Narious Das","Mr. Vipul Shah","Mr. Somesh Jha","Mr. Kamal Desai"],
    attendedBy: ["Abhishek Panchal","Mehul Mehta","Harsh Chovatiya","Mr. Narious Das","Mr. Vipul Shah","Mr. Somesh Jha","Mr. Kamal Desai"],
    statuses: ["Open","In Pending","Close"]
  };

  Object.keys(defaultMasters).forEach(key => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(defaultMasters[key]));
  });

  if (!localStorage.getItem('incidents')) localStorage.setItem('incidents', JSON.stringify([]));
  
  if (!localStorage.getItem('users')) {
    localStorage.setItem('users', JSON.stringify([{
      id: 1, empId: "99000206", name: "Administrator", username: "admin",
      password: "admin123", role: "admin", active: true
    }]));
  }
}
initData();

// ==================== UTILITY ====================
function generateIncidentNumber() {
  const now = new Date();
  const fy = (now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear()-1).toString().slice(-2) +
             ((now.getMonth() >= 3 ? now.getFullYear()+1 : now.getFullYear()).toString().slice(-2));
  const prefix = `IN ${fy} `;
  let incidents = JSON.parse(localStorage.getItem('incidents') || '[]');
  const max = incidents.filter(i => i.incidentNo?.startsWith(prefix))
                       .map(i => parseInt(i.incidentNo.slice(-5)) || 0)
                       .reduce((a,b)=>Math.max(a,b),0);
  return prefix + String(max+1).padStart(5,'0');
}


// Returns "2526" for financial year April 2025 – March 2026, etc.
function getCurrentFinancialYearCode(date = new Date()) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1; // 1=Jan ... 12=Dec

    let startYear, endYear;
    if (month >= 4) {
        startYear = year;
        endYear   = year + 1;
    } else {
        startYear = year - 1;
        endYear   = year;
    }

    return `${String(startYear).slice(-2)}${String(endYear).slice(-2)}`;
}



// ==================== PAGE LOADER ====================
function loadPage(page) {
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  document.getElementById('mainContent').innerHTML = '';

  if (page === 'dashboard') renderDashboard();
  else if (page === 'incidents') renderIncidents();
  else if (page === 'users' && currentUser.role === 'admin') renderUsers();
  else if (page === 'masters' && currentUser.role === 'admin') renderMasters();
  else if (page === 'reports') renderReports();
  else if (page === 'settings') renderSettings();

  const link = document.querySelector(`a[onclick="loadPage('${page}')"]`);
  if (link) link.classList.add('active');
}

// ==================== DASHBOARD ====================
function renderDashboard() {
  const incidents = JSON.parse(localStorage.getItem('incidents') || '[]');
  const total = incidents.length;
  const open = incidents.filter(i => i.status === "Open").length;
  const pending = incidents.filter(i => i.status === "In Pending").length;
  const closed = incidents.filter(i => i.status === "Close").length;

  document.getElementById('mainContent').innerHTML = `
    <div class="container-fluid">
      <h2 class="mb-4 text-danger fw-bold">Dashboard</h2>
      <div class="row g-4 mb-5">
        <div class="col-md-3"><div class="card text-white bg-primary shadow pointer" onclick="showDashboardIncidents('all')"><div class="card-body text-center py-4"><h1>${total}</h1><h5>Total</h5></div></div></div>
        <div class="col-md-3"><div class="card text-white bg-warning shadow pointer" onclick="showDashboardIncidents('Open')"><div class="card-body text-center py-4"><h1>${open}</h1><h5>Open</h5></div></div></div>
        <div class="col-md-3"><div class="card text-white bg-info shadow pointer" onclick="showDashboardIncidents('In Pending')"><div class="card-body text-center py-4"><h1>${pending}</h1><h5>Pending</h5></div></div></div>
        <div class="col-md-3"><div class="card text-white bg-success shadow pointer" onclick="showDashboardIncidents('Close')"><div class="card-body text-center py-4"><h1>${closed}</h1><h5>Closed</h5></div></div></div>
      </div>

      <div class="row mb-5">
        <div class="col-md-8 mx-auto">
          <div class="card shadow-sm">
            <div class="card-header text-center fw-bold">Status Distribution</div>
            <div class="card-body" style="height:350px;"><canvas id="statusPieChart"></canvas></div>
          </div>
        </div>
      </div>

      <div id="dashboardTableContainer">
        <h4 class="mb-3 fw-bold text-danger" id="dashboardTableTitle">All Incidents</h4>
        <div class="card shadow-sm">
          <div class="card-body p-0 table-responsive">
            <table class="table table-bordered table-hover mb-0">
              <thead class="table-dark">
                <tr>
                  <th>Incident No.</th><th>Date</th><th>Type</th><th>Mode</th><th>Given By</th>
                  <th>Application</th><th>Module</th><th>Details</th><th>Priority</th>
                  <th>Received By</th><th>Attended By</th><th>Followup</th><th>Status</th><th>Remark</th><th>Edit</th>
                </tr>
              </thead>
              <tbody id="dashboardTableBody"></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;

  renderDashboardStatusChart(incidents);
  showDashboardIncidents('all');
}

function renderDashboardStatusChart(data) {
  const ctx = document.getElementById('statusPieChart');
  if (!ctx) return;
  if (window.dashboardStatusChart) window.dashboardStatusChart.destroy();

  const counts = {
    Open: data.filter(i => i.status === 'Open').length,
    'In Pending': data.filter(i => i.status === 'In Pending').length,
    Close: data.filter(i => i.status === 'Close').length
  };

  window.dashboardStatusChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Open', 'In Pending', 'Close'],
      datasets: [{ data: [counts.Open, counts['In Pending'], counts.Close], backgroundColor: ['#ffc107','#17a2b8','#28a745'] }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
  });
}

function showDashboardIncidents(filter) {
  let incidents = JSON.parse(localStorage.getItem('incidents') || '[]');
  if (filter !== 'all') incidents = incidents.filter(i => i.status === filter);

  renderDashboardStatusChart(incidents);

  const tbody = document.getElementById('dashboardTableBody');
  document.getElementById('dashboardTableTitle').textContent = filter === 'all' ? 'All Incidents' : filter + ' Incidents';

  tbody.innerHTML = incidents.length === 0 
    ? `<tr><td colspan="15" class="text-center py-4 text-muted">No incidents found</td></tr>`
    : incidents.map((inc, idx) => `
      <tr>
        <td><strong>${inc.incidentNo||'-'}</strong></td>
        <td>${inc.date||'-'}</td>
        <td>${inc.incidentType||'-'}</td>
        <td>${inc.receivedMode||'-'}</td>
        <td>${inc.givenBy||'-'}</td>
        <td>${inc.application||'-'}</td>
        <td>${inc.module||'-'}</td>
        <td title="${inc.details||''}">${(inc.details||'').substring(0,60)}${(inc.details||'').length>60?'...':''}</td>
        <td>${inc.priority||'-'}</td>
        <td>${inc.receivedBy||'-'}</td>
        <td>${inc.attendedBy||'-'}</td>
        <td>${inc.followup||'-'}</td>
        <td><span class="badge ${inc.status==='Close'?'bg-success':inc.status==='Open'?'bg-warning':'bg-info'}">${inc.status||'-'}</span></td>
        <td title="${inc.solution||''}">${(inc.solution||'').substring(0,60)}${(inc.solution||'').length>60?'...':''}</td>
        <td><button class="btn btn-sm btn-outline-danger" onclick="showAddModal(${idx})"><i class="bi bi-pencil-square"></i></button></td>
      </tr>`).join('');
}


function deleteFromDashboard(globalIndex) {
  if (!confirm("Delete this incident?")) return;

  let incidents = JSON.parse(localStorage.getItem('incidents') || '[]');
  incidents.splice(globalIndex, 1);
  localStorage.setItem('incidents', JSON.stringify(incidents));

  // Refresh dashboard table (stay on current filter)
  const currentTitle = document.getElementById('dashboardTableTitle')?.textContent || '';
  let currentFilter = 'all';
  if (currentTitle.includes('Open')) currentFilter = 'Open';
  if (currentTitle.includes('In Pending')) currentFilter = 'In Pending';
  if (currentTitle.includes('Close')) currentFilter = 'Close';

  showDashboardIncidents(currentFilter);

  // Optional: refresh dashboard counts
  renderDashboard();
}




// ==================== INCIDENT MANAGEMENT ====================
function renderIncidents() {
  let incidents = JSON.parse(localStorage.getItem('incidents') || '[]');
  incidents.sort((a,b) => (b.incidentNo || '').localeCompare(a.incidentNo || ''));

  let html = `
    <h3 class="mb-4 text-danger fw-bold">Incident Management</h3>
    <button class="btn btn-danger mb-3" onclick="showAddModal()">+ Add New Incident</button>
    <div class="table-responsive" style="max-height:70vh;">
      <table class="table table-bordered table-hover table-sm">
        <thead class="table-dark">
          <tr>
            <th>Incident No.</th><th>Date</th><th>Type</th><th>Mode</th><th>Given By</th><th>Application</th>
            <th>Module</th><th>Details</th><th>Priority</th><th>Received By</th><th>Attended By</th>
            <th>Followup</th><th>Status</th><th>Remark</th><th>Edit</th>
          </tr>
        </thead>
        <tbody>${incidents.map((inc,i) => `
          <tr>
            <td><strong>${inc.incidentNo||'-'}</strong></td>
            <td>${inc.date||'-'}</td>
            <td>${inc.incidentType||'-'}</td>
            <td>${inc.receivedMode||'-'}</td>
            <td>${inc.givenBy||'-'}</td>
            <td>${inc.application||'-'}</td>
            <td>${inc.module||'-'}</td>
            <td title="${inc.details||''}">${(inc.details||'').substring(0,60)}${(inc.details||'').length>60?'...':''}</td>
            <td>${inc.priority||'-'}</td>
            <td>${inc.receivedBy||'-'}</td>
            <td>${inc.attendedBy||'-'}</td>
            <td>${inc.followup||'-'}</td>
            <td><span class="badge ${inc.status==='Close'?'bg-success':inc.status==='Open'?'bg-warning':'bg-info'}">${inc.status}</span></td>
            <td title="${inc.solution||''}">${(inc.solution||'').substring(0,60)}${(inc.solution||'').length>60?'...':''}</td>
            <td><button class="btn btn-sm btn-outline-danger" onclick="showAddModal(${i})"><i class="bi bi-pencil-square"></i></button></td>
          </tr>`).join('') || '<tr><td colspan="15" class="text-center py-5 text-muted">No incidents recorded yet</td></tr>'}</tbody>
      </table>
    </div>`;
  document.getElementById('mainContent').innerHTML = html;
}

function showFilteredIncidents(statusFilter) {
  // Switch to Incident Management page
  loadPage('incidents');

  // Small delay so the page renders first
  setTimeout(() => {
    // Filter the table
    const rows = document.querySelectorAll('#mainContent tbody tr');

    rows.forEach(row => {
      const statusCell = row.querySelector('td:nth-child(5) .badge'); // status is 5th column
      if (!statusCell) return;

      const rowStatus = statusCell.textContent.trim();

      if (statusFilter === 'all') {
        row.style.display = '';
      } else {
        row.style.display = (rowStatus === statusFilter) ? '' : 'none';
      }
    });

    // Optional: update page title to show what is filtered
    const title = document.querySelector('#mainContent h3');
    if (title) {
      if (statusFilter === 'all') {
        title.textContent = 'Incident Management - All Incidents';
      } else {
        title.textContent = `Incident Management - ${statusFilter} Incidents`;
      }
    }

  }, 100);
}


// ==================== ADD / EDIT MODAL (Beautiful Red/Pink Theme) ====================
function showAddModal(editIndex = null) {
  const isEdit = editIndex !== null;
  const incidents = JSON.parse(localStorage.getItem('incidents') || '[]');
  const inc = isEdit ? incidents[editIndex] : {};

  const modalHTML = `
    <div class="modal fade show" id="incidentModal" tabindex="-1" style="display:block; background:rgba(0,0,0,0.7);">
      <div class="modal-dialog modal-xl modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">${isEdit ? 'Edit Incident' : 'Add New Incident'}</h5>
            <button type="button" class="btn-close btn-close-white" onclick="closeModal()"></button>
          </div>
          <div class="modal-body">
            <form id="incidentForm">
              <div class="row g-3">
                <div class="col-12"><label class="form-label fw-bold">Incident No.</label><input type="text" class="form-control bg-light" value="${inc.incidentNo || 'Will be generated automatically'}" readonly></div>
                <div class="col-md-6"><label>Date of Incident</label><input type="date" id="date" class="form-control" value="${inc.date||''}" required></div>
                <div class="col-md-6"><label>Incident Type</label><select id="incidentType" class="form-select" required></select></div>
                <div class="col-md-6"><label>Received Mode</label><select id="receivedMode" class="form-select" required></select></div>
                <div class="col-md-6"><label>Given By</label><select id="givenBy" class="form-select" required></select></div>
                <div class="col-md-6"><label>Application</label><select id="application" class="form-select" required></select></div>
                <div class="col-md-6"><label>Module</label><input type="text" id="module" class="form-control" value="${inc.module||''}"></div>
                <div class="col-12"><label>Incident Details</label><textarea id="details" class="form-control" rows="3" required>${inc.details||''}</textarea></div>
                <div class="col-md-6"><label>Priority</label><select id="priority" class="form-select" required></select></div>
                <div class="col-md-6"><label>Received By</label><select id="receivedBy" class="form-select" required></select></div>
                <div class="col-md-6"><label>Attended by</label><select id="attendedBy" class="form-select" required></select></div>
                <div class="col-md-6"><label>Completion/Followup Date</label><input type="date" id="followup" class="form-control" value="${inc.followup||''}"></div>
                <div class="col-md-6"><label>Status</label><select id="status" class="form-select" required></select></div>
                <div class="col-12"><label>Solution / Remark</label><textarea id="solution" class="form-control" rows="3">${inc.solution||''}</textarea></div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
            <button class="btn btn-danger" onclick="saveIncident(${editIndex})">Save Incident</button>
          </div>
        </div>
      </div>
    </div>`;

  const div = document.createElement('div');
  div.innerHTML = modalHTML;
  document.body.appendChild(div);

  // Populate dropdowns with Select2
  setTimeout(() => {
    const dropdowns = [
      {id:'incidentType', key:'incidentTypes'},
      {id:'receivedMode', key:'receivedModes'},
      {id:'givenBy', key:'givenBy'},
      {id:'application', key:'applications'},
      {id:'priority', key:'priorities'},
      {id:'receivedBy', key:'receivedBy'},
      {id:'attendedBy', key:'attendedBy'},
      {id:'status', key:'statuses'}
    ];

    dropdowns.forEach(d => {
      const sel = document.getElementById(d.id);
      if (!sel) return;
      if ($(sel).hasClass('select2-hidden-accessible')) $(sel).select2('destroy');

      sel.innerHTML = '<option value="">-- Select --</option>';
      JSON.parse(localStorage.getItem(d.key)||'[]').forEach(val => {
        const opt = new Option(val, val);
        if (inc[d.id] === val) opt.selected = true;
        sel.appendChild(opt);
      });

      $(sel).select2({
        placeholder: "Search or select...",
        allowClear: true,
        width: '100%',
        dropdownParent: $('#incidentModal')
      });
    });
  }, 300);
}

function saveIncident(editIndex) {
  const form = document.getElementById('incidentForm');
  if (!form.checkValidity()) { form.reportValidity(); return; }

  let incidents = JSON.parse(localStorage.getItem('incidents') || '[]');

  const data = {
    incidentNo: editIndex !== null ? incidents[editIndex].incidentNo : generateIncidentNumber(),
    date: document.getElementById('date').value,
    incidentType: document.getElementById('incidentType').value,
    receivedMode: document.getElementById('receivedMode').value,
    givenBy: document.getElementById('givenBy').value,
    application: document.getElementById('application').value,
    module: document.getElementById('module').value,
    details: document.getElementById('details').value,
    priority: document.getElementById('priority').value,
    receivedBy: document.getElementById('receivedBy').value,
    attendedBy: document.getElementById('attendedBy').value,
    followup: document.getElementById('followup').value,
    status: document.getElementById('status').value,
    solution: document.getElementById('solution').value
  };

  if (editIndex !== null) incidents[editIndex] = data;
  else incidents.push(data);

  localStorage.setItem('incidents', JSON.stringify(incidents));
  closeModal();
  loadPage('incidents');
}

function deleteIncident(index) {
  if (!confirm("Delete this incident?")) return;
  let incidents = JSON.parse(localStorage.getItem('incidents') || '[]');
  incidents.splice(index, 1);
  localStorage.setItem('incidents', JSON.stringify(incidents));
  renderIncidents();
}




function closeModal() {
  const modal = document.getElementById('incidentModal');
  if (modal) modal.remove();
}

// ==================== MASTERS (Full Working) ====================
function renderMasters() {
  const mastersList = [
    {key:'applications', label:'Applications'},
    {key:'givenBy', label:'Given By'},
    {key:'incidentTypes', label:'Incident Types'},
    {key:'receivedModes', label:'Received Modes'},
    {key:'priorities', label:'Priorities'},
    {key:'receivedBy', label:'Received By'},
    {key:'attendedBy', label:'Attended By'},
    {key:'statuses', label:'Statuses'}
  ];

  let html = `<h3 class="mb-4 text-danger fw-bold">Masters Management</h3><div class="accordion" id="mastersAccordion">`;

  mastersList.forEach((m, i) => {
    const items = JSON.parse(localStorage.getItem(m.key) || '[]');
    html += `
      <div class="accordion-item">
        <h2 class="accordion-header">
          <button class="accordion-button ${i===0 ? '' : 'collapsed'}" type="button" data-bs-toggle="collapse" data-bs-target="#m${i}">
            ${m.label} (${items.length})
          </button>
        </h2>
        <div id="m${i}" class="accordion-collapse collapse ${i===0 ? 'show' : ''}" data-bs-parent="#mastersAccordion">
          <div class="accordion-body">
            <div class="input-group mb-3">
              <input type="text" id="search_${m.key}" class="form-control" placeholder="Search..." onkeyup="filterMasterItems('${m.key}')">
            </div>
            <div class="input-group mb-3">
              <input type="text" id="add_${m.key}" class="form-control" placeholder="Add new item...">
              <button class="btn btn-danger" onclick="addMaster('${m.key}')">Add</button>
            </div>
            <ul class="list-group" id="list_${m.key}">
              ${items.map((item, idx) => `
                <li class="list-group-item d-flex justify-content-between align-items-center">
                  ${item}
                  <button class="btn btn-sm btn-outline-danger" onclick="deleteMaster('${m.key}', ${idx})">Delete</button>
                </li>`).join('')}
              ${items.length === 0 ? '<li class="list-group-item text-muted">No items yet</li>' : ''}
            </ul>
          </div>
        </div>
      </div>`;
  });
  html += `</div>`;
  document.getElementById('mainContent').innerHTML = html;
}

function filterMasterItems(key) {
  const term = document.getElementById(`search_${key}`).value.toLowerCase().trim();
  document.querySelectorAll(`#list_${key} .list-group-item`).forEach(item => {
    item.style.display = item.textContent.toLowerCase().includes(term) ? '' : 'none';
  });
}

function addMaster(key) {
  const input = document.getElementById(`add_${key}`);
  const val = input.value.trim();
  if (!val) return;

  let arr = JSON.parse(localStorage.getItem(key) || '[]');
  if (arr.includes(val)) { alert("Item already exists!"); return; }

  arr.push(val);
  localStorage.setItem(key, JSON.stringify(arr));
  input.value = '';
  renderMasters();
}

function deleteMaster(key, idx) {
  if (!confirm("Delete this item?")) return;
  let arr = JSON.parse(localStorage.getItem(key) || '[]');
  arr.splice(idx, 1);
  localStorage.setItem(key, JSON.stringify(arr));
  renderMasters();
}


// ==================== USERS (Full) ====================
// ==================== USERS (FULL DETAILS) ====================
// ==================== USERS MANAGEMENT (Updated as requested) ====================
function renderUsers() {
  let users = JSON.parse(localStorage.getItem('users') || '[]');

  let html = `
    <h3 class="mb-4 text-danger fw-bold">Users Management</h3>
    
    <button class="btn btn-danger mb-3" onclick="showAddUserModal()">
      <i class="bi bi-plus-circle"></i> Add New User
    </button>

    <div class="table-responsive">
      <table class="table table-bordered table-hover align-middle">
        <thead class="table-dark">
          <tr>
            <th>EMP ID</th>
            <th>Full Name</th>
            <th>Username</th>
            <th>Contact</th>
            <th>Email</th>
            <th>Role</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>`;

  users.forEach((u, i) => {
    const fullName = u.name || `${u.firstName || ''} ${u.lastName || ''}`.trim() || '-';
    
    const statusBadge = (u.active !== false) 
      ? `<span class="badge bg-success">Active</span>` 
      : `<span class="badge bg-danger">Inactive</span>`;

    // Row background color for Inactive users
    const rowClass = (u.active === false) ? 'table-danger' : '';

    html += `
      <tr class="${rowClass}">
        <td><strong>${u.empId || '-'}</strong></td>
        <td>${fullName}</td>
        <td>${u.username || '-'}</td>
        <td>${u.contact || '-'}</td>
        <td>${u.email || '-'}</td>
        <td><span class="badge bg-secondary">${u.role || 'user'}</span></td>
        <td>${statusBadge}</td>
        <td>
          <button class="btn btn-sm btn-outline-danger" onclick="showAddUserModal(${i})">
            <i class="bi bi-pencil-square"></i> Edit
          </button>
        </td>
      </tr>`;
  });

  if (users.length === 0) {
    html += `<tr><td colspan="8" class="text-center py-5 text-muted">No users found</td></tr>`;
  }

  html += `</tbody></table></div>`;
  
  document.getElementById('mainContent').innerHTML = html;
}


// Toggle Active / Inactive (except Admin)
function toggleUserStatus(index) {
  let users = JSON.parse(localStorage.getItem('users') || '[]');
  if (!users[index] || users[index].role === 'admin') return;

  users[index].active = !users[index].active;
  localStorage.setItem('users', JSON.stringify(users));
  renderUsers();
}

// Show Add / Edit User Modal with all fields
function showAddUserModal(editIndex = null) {
  const isEdit = editIndex !== null;
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const user = isEdit ? users[editIndex] : {};

  const modalHTML = `
    <div class="modal fade show" id="userModal" tabindex="-1" style="display:block; background:rgba(0,0,0,0.7);">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">${isEdit ? 'Edit User' : 'Add New User'}</h5>
            <button type="button" class="btn-close btn-close-white" onclick="closeUserModal()"></button>
          </div>
          <div class="modal-body">
            <form id="userForm">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label fw-bold">EMP ID</label>
                  <input type="text" id="newEmpId" class="form-control" value="${user.empId || ''}" placeholder="EMP ID">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-bold">Username <span class="text-danger">*</span></label>
                  <input type="text" id="newUsername" class="form-control" value="${user.username || ''}" required>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-bold">${isEdit ? 'New Password (leave blank to keep current)' : 'Password <span class="text-danger">*</span>'}</label>
                  <input type="password" id="newPassword" class="form-control" placeholder="Minimum 6 characters">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-bold">Full Name <span class="text-danger">*</span></label>
                  <input type="text" id="newName" class="form-control" value="${user.name || ''}" required>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-bold">Contact Number</label>
                  <input type="tel" id="newContact" class="form-control" value="${user.contact || ''}">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-bold">Email</label>
                  <input type="email" id="newEmail" class="form-control" value="${user.email || ''}">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-bold">Role</label>
                  <select id="newRole" class="form-select">
                    <option value="user" ${user.role === 'user' ? 'selected' : ''}>User</option>
                    <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                  </select>
                </div>
                <div class="col-12">
                  <div class="form-check">
                    <input class="form-check-input" type="checkbox" id="newActive" ${user.active !== false ? 'checked' : ''}>
                    <label class="form-check-label fw-bold" for="newActive">Active User</label>
                  </div>
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeUserModal()">Cancel</button>
            <button class="btn btn-danger" onclick="saveUser(${editIndex})">${isEdit ? 'Update User' : 'Create User'}</button>
          </div>
        </div>
      </div>
    </div>`;

  const div = document.createElement('div');
  div.innerHTML = modalHTML;
  document.body.appendChild(div);
}

function closeUserModal() {
  const modal = document.getElementById('userModal');
  if (modal) modal.remove();
}

function saveUser(editIndex) {
  const empId = document.getElementById('newEmpId').value.trim();
  const username = document.getElementById('newUsername').value.trim();
  const password = document.getElementById('newPassword').value.trim();
  const name = document.getElementById('newName').value.trim();
  const contact = document.getElementById('newContact').value.trim();
  const email = document.getElementById('newEmail').value.trim();
  const role = document.getElementById('newRole').value;
  const active = document.getElementById('newActive').checked;

  if (!username || !name) {
    alert("Username and Full Name are required!");
    return;
  }

  let users = JSON.parse(localStorage.getItem('users') || '[]');

  if (editIndex === null) {
    // Add new user
    if (users.some(u => u.username === username)) {
      alert("Username already exists!");
      return;
    }
    if (!password || password.length < 6) {
      alert("Password is required and must be at least 6 characters!");
      return;
    }

    users.push({
      id: Date.now(),
      empId,
      name,
      username,
      password,
      contact,
      email,
      role,
      active: active
    });
  } else {
    // Edit existing user
    if (password && password.length >= 6) users[editIndex].password = password;
    users[editIndex].empId = empId;
    users[editIndex].name = name;
    users[editIndex].contact = contact;
    users[editIndex].email = email;
    users[editIndex].role = role;
    users[editIndex].active = active;
  }

  localStorage.setItem('users', JSON.stringify(users));
  closeUserModal();
  renderUsers();

  alert(editIndex === null ? "User created successfully!" : "User updated successfully!");
}
////////////




function addUser() {
  const empId     = document.getElementById('newEmpId').value.trim();
  const username  = document.getElementById('newUsername').value.trim();
  const password  = document.getElementById('newPassword').value.trim();
  const firstName = document.getElementById('newFirstName').value.trim();
  const lastName  = document.getElementById('newLastName').value.trim();
  const contact   = document.getElementById('newContact').value.trim();
  const email     = document.getElementById('newEmail').value.trim();
  const role      = document.getElementById('newRole').value;

  if (!username || !password || !firstName || !lastName) {
    alert("Username, Password, First Name and Last Name are required!");
    return;
  }

  let users = JSON.parse(localStorage.getItem('users') || '[]');

  if (users.some(u => u.username === username)) {
    alert("Username already exists!");
    return;
  }

  users.push({
    id: Date.now(),
    empId: empId,
    firstName: firstName,
    lastName: lastName,
    username: username,
    password: password,
    contact: contact,
    email: email,
    role: role,
    active: true
  });

  localStorage.setItem('users', JSON.stringify(users));
  
  alert(`User created successfully!\nUsername: ${username}\nPassword: ${password}`);
  
  renderUsers();   // Refresh the table
}

// Reset User Password to Default "welcome123"
function resetUserPassword(index) {
  if (!confirm("Are you sure you want to reset this user's password to 'welcome123'?")) {
    return;
  }

  let users = JSON.parse(localStorage.getItem('users') || '[]');
  
  if (users[index]) {
    users[index].password = "welcome123";
    localStorage.setItem('users', JSON.stringify(users));
    
    alert(`Password reset successfully!\n\nUsername: ${users[index].username}\nNew Password: welcome123`);
    renderUsers();
  }
}

// Save User (Add or Edit)

// Edit User - Open modal with data
function editUser(index) {
  showAddUserModal(index);
}

// Close User Modal






// ==================== REPORTS (FULL EXPANDED) ====================
function renderReports() {
  const incidents = JSON.parse(localStorage.getItem('incidents') || '[]');

  let html = `
    <div class="container-fluid">
      <h3 class="mb-4 text-danger fw-bold">Incident Reports</h3>

      <!-- Filter Section -->
      <div class="card shadow-sm mb-4">
        <div class="card-header bg-danger text-white">
          <strong>Filters</strong>
        </div>
        <div class="card-body">
          <div class="row g-3">

            <div class="col-md-3">
              <label class="form-label">From Date</label>
              <input type="date" id="reportFromDate" class="form-control">
            </div>
            <div class="col-md-3">
              <label class="form-label">To Date</label>
              <input type="date" id="reportToDate" class="form-control">
            </div>

            <div class="col-md-3">
              <label class="form-label">Status</label>
              <select id="reportStatus" class="form-select"></select>
            </div>

            <div class="col-md-3">
              <label class="form-label">Application</label>
              <select id="reportApplication" class="form-select"></select>
            </div>

            <div class="col-md-3">
              <label class="form-label">Priority</label>
              <select id="reportPriority" class="form-select"></select>
            </div>

            <div class="col-md-3">
              <label class="form-label">Given By</label>
              <select id="reportGivenBy" class="form-select"></select>
            </div>

            <div class="col-12">
              <label class="form-label">Search in Incident Details</label>
              <input type="text" id="reportSearchDetails" class="form-control" placeholder="Type keywords...">
            </div>

            <div class="col-12 d-flex gap-2">
              <button class="btn btn-danger flex-grow-1" onclick="applyReportFilters()">Apply Filters</button>
              <button class="btn btn-outline-secondary" onclick="resetReportFilters()">Reset Filters</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Summary Cards + Chart -->
      <div class="row g-4 mb-4">
        <div class="col-md-6">
          <div class="card shadow-sm h-100">
            <div class="card-header bg-danger text-white"><strong>Summary</strong></div>
            <div class="card-body" id="reportSummary"></div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="card shadow-sm h-100">
            <div class="card-header bg-danger text-white"><strong>Status Distribution</strong></div>
            <div class="card-body" style="height:280px;">
              <canvas id="reportStatusPieChart"></canvas>
            </div>
          </div>
        </div>
      </div>

      <!-- Export Buttons -->
      <div class="mb-3 d-flex gap-2">
        <button class="btn btn-success" onclick="exportToCSV()">Export to CSV (Excel)</button>
        <button class="btn btn-danger" onclick="exportToPDF()">Export to PDF</button>
      </div>

      <!-- Results Table -->
      <div class="card shadow-sm">
        <div class="card-header bg-danger text-white d-flex justify-content-between">
          <strong>Results <span id="resultCount">(0 records)</span></strong>
        </div>
        <div class="card-body p-0">
          <div class="table-responsive" style="max-height: 500px;">
            <table class="table table-bordered table-hover mb-0" id="reportTable">
              <thead class="table-dark">
                <tr>
                  <th>Incident No.</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Application</th>
                  <th>Given By</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody id="reportTableBody"></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;

  document.getElementById('mainContent').innerHTML = html;

  populateFilterDropdowns();
  displayReportResults(incidents);
}

// Populate dropdowns in Reports
function populateFilterDropdowns() {
  const masters = {
    reportStatus: 'statuses',
    reportApplication: 'applications',
    reportPriority: 'priorities',
    reportGivenBy: 'givenBy'
  };

  Object.entries(masters).forEach(([selectId, storageKey]) => {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    sel.innerHTML = '<option value="">All</option>';
    JSON.parse(localStorage.getItem(storageKey)||'[]').forEach(item => {
      sel.innerHTML += `<option value="${item}">${item}</option>`;
    });
  });
}

function resetReportFilters() {
  document.getElementById('reportFromDate').value = '';
  document.getElementById('reportToDate').value = '';
  document.getElementById('reportSearchDetails').value = '';
  document.querySelectorAll('select[id^="report"]').forEach(s => s.value = '');
  applyReportFilters();
}

function applyReportFilters() {
  let filtered = JSON.parse(localStorage.getItem('incidents') || '[]');

  const fromDate = document.getElementById('reportFromDate').value;
  const toDate = document.getElementById('reportToDate').value;
  const status = document.getElementById('reportStatus').value;
  const app = document.getElementById('reportApplication').value;
  const prio = document.getElementById('reportPriority').value;
  const givenBy = document.getElementById('reportGivenBy').value;
  const search = document.getElementById('reportSearchDetails').value.trim().toLowerCase();

  if (fromDate) filtered = filtered.filter(i => i.date >= fromDate);
  if (toDate) filtered = filtered.filter(i => i.date <= toDate);
  if (status) filtered = filtered.filter(i => i.status === status);
  if (app) filtered = filtered.filter(i => i.application === app);
  if (prio) filtered = filtered.filter(i => i.priority === prio);
  if (givenBy) filtered = filtered.filter(i => i.givenBy === givenBy);
  if (search) filtered = filtered.filter(i => (i.details || '').toLowerCase().includes(search));

  displayReportResults(filtered);
}

function displayReportResults(data) {
  const tbody = document.getElementById('reportTableBody');
  const countSpan = document.getElementById('resultCount');
  const summaryDiv = document.getElementById('reportSummary');

  tbody.innerHTML = '';
  countSpan.textContent = `(${data.length} records)`;

  if (data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-5 text-muted">No matching records found</td></tr>`;
    summaryDiv.innerHTML = '';
    if (window.reportChart) window.reportChart.destroy();
    return;
  }

  // Summary Cards
  const open = data.filter(i => i.status === 'Open').length;
  const pending = data.filter(i => i.status === 'In Pending').length;
  const closed = data.filter(i => i.status === 'Close').length;

  summaryDiv.innerHTML = `
    <div class="row g-3">
      <div class="col-3"><div class="card bg-primary text-white text-center p-3"><h4>${data.length}</h4><small>Total</small></div></div>
      <div class="col-3"><div class="card bg-warning text-white text-center p-3"><h4>${open}</h4><small>Open</small></div></div>
      <div class="col-3"><div class="card bg-info text-white text-center p-3"><h4>${pending}</h4><small>Pending</small></div></div>
      <div class="col-3"><div class="card bg-success text-white text-center p-3"><h4>${closed}</h4><small>Closed</small></div></div>
    </div>`;

  // Table
  data.forEach(inc => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><strong>${inc.incidentNo || '-'}</strong></td>
      <td>${inc.date || '-'}</td>
      <td>${inc.incidentType || '-'}</td>
      <td>${inc.application || '-'}</td>
      <td>${inc.givenBy || '-'}</td>
      <td>${inc.priority || '-'}</td>
      <td><span class="badge ${inc.status==='Close'?'bg-success':inc.status==='Open'?'bg-warning':'bg-info'}">${inc.status || '-'}</span></td>
      <td title="${inc.details||''}">${(inc.details||'').substring(0,80)}${(inc.details||'').length>80?'...':''}</td>
    `;
    tbody.appendChild(row);
  });

  // Status Pie Chart
  renderReportStatusChart(data);
}

function renderReportStatusChart(data) {
  const ctx = document.getElementById('reportStatusPieChart');
  if (!ctx) return;
  if (window.reportChart) window.reportChart.destroy();

  const counts = {
    Open: data.filter(i => i.status === 'Open').length,
    'In Pending': data.filter(i => i.status === 'In Pending').length,
    Close: data.filter(i => i.status === 'Close').length
  };

  window.reportChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Open', 'In Pending', 'Close'],
      datasets: [{
        data: [counts.Open, counts['In Pending'], counts.Close],
        backgroundColor: ['#ffc107', '#17a2b8', '#28a745']
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } }
    }
  });
}

function renderReportCharts(data) {
  destroyCharts();

  // Status Pie
  const statusCounts = {
    Open: data.filter(i => i.status === 'Open').length,
    'In Pending': data.filter(i => i.status === 'In Pending').length,
    Close: data.filter(i => i.status === 'Close').length
  };

  statusChart = new Chart(document.getElementById('statusPieChart'), {
    type: 'pie',
    data: {
      labels: ['Open', 'In Pending', 'Close'],
      datasets: [{
        data: [statusCounts.Open, statusCounts['In Pending'], statusCounts.Close],
        backgroundColor: ['#ffc107', '#17a2b8', '#28a745'],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'bottom' } }
    }
  });

}

function destroyCharts() {
  if (statusChart) { statusChart.destroy(); statusChart = null; }
  if (appChart)    { appChart.destroy();    appChart = null;    }
}


// Export Functions
function exportToCSV() {
  const incidents = JSON.parse(localStorage.getItem('incidents') || '[]');
  if (incidents.length === 0) return alert("No data to export!");

  let csv = "Incident No.,Date,Type,Mode,Given By,Application,Module,Details,Priority,Received By,Attended By,Followup,Status,Solution\n";
  incidents.forEach(inc => {
    csv += `"${inc.incidentNo||''}","${inc.date||''}","${inc.incidentType||''}","${inc.receivedMode||''}","${inc.givenBy||''}","${inc.application||''}","${inc.module||''}","${(inc.details||'').replace(/"/g,'""')}","${inc.priority||''}","${inc.receivedBy||''}","${inc.attendedBy||''}","${inc.followup||''}","${inc.status||''}","${(inc.solution||'').replace(/"/g,'""')}"\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `HOCCO_Incidents_${new Date().toISOString().slice(0,10)}.csv`;
  link.click();
}

function exportToPDF() {
  alert("PDF Export will be fully enabled in next update.\n\nFor now, use CSV export.");
}


// 11. Settings Page (mainly Change Password for now)
function renderSettings() {
  const html = `
    <div class="container-fluid">
      <h3 class="mb-4">Settings</h3>
      
      <div class="row justify-content-center">
        <div class="col-md-6 col-lg-5">
          <div class="card shadow-sm">
            <div class="card-header bg-light">
              <strong>Change Password</strong>
            </div>
            <div class="card-body">
              <form id="changePasswordForm">
                <div class="mb-3">
                  <label class="form-label">Current Password</label>
                  <input type="password" id="currentPass" class="form-control" required>
                </div>
                <div class="mb-3">
                  <label class="form-label">New Password</label>
                  <input type="password" id="newPass" class="form-control" required minlength="6">
                </div>
                <div class="mb-3">
                  <label class="form-label">Confirm New Password</label>
                  <input type="password" id="confirmNewPass" class="form-control" required>
                </div>
                
                <button type="submit" class="btn btn-primary w-100">Update Password</button>
              </form>
            </div>
          </div>

          <!-- You can add more settings cards here later -->
          <!-- Example: <div class="card mt-4"> ... Profile, Notifications, etc. ... </div> -->

        </div>
      </div>
    </div>
  `;

  document.getElementById('mainContent').innerHTML = html;

  // Handle form submission
  document.getElementById('changePasswordForm').addEventListener('submit', function(e) {
    e.preventDefault();

    const current = document.getElementById('currentPass').value.trim();
    const newP   = document.getElementById('newPass').value.trim();
    const confirm= document.getElementById('confirmNewPass').value.trim();

    if (newP !== confirm) {
      alert("New password and confirmation do not match!");
      return;
    }

    if (newP.length < 6) {
      alert("New password must be at least 6 characters long!");
      return;
    }

    // Verify current password
    if (current !== currentUser.password) {
      alert("Current password is incorrect!");
      return;
    }

    // Update in localStorage
    let users = JSON.parse(localStorage.getItem('users') || '[]');
    const userIndex = users.findIndex(u => u.username === currentUser.username);
    
    if (userIndex !== -1) {
      users[userIndex].password = newP;
      localStorage.setItem('users', JSON.stringify(users));

      // Update current session user
      currentUser.password = newP;
      sessionStorage.setItem('loggedUser', JSON.stringify(currentUser));

      alert("Password changed successfully! Please use the new password next time.");
      
      // Optional: clear form
      document.getElementById('changePasswordForm').reset();
    } else {
      alert("Error: User not found in database.");
    }
  });
}


// Logout
function logout() {
  sessionStorage.clear();
  window.location.href = "index.html";
}

// Hide admin links for normal users
if (currentUser.role !== 'admin') {
  const usersLink = document.getElementById('usersLink');
  const mastersLink = document.getElementById('mastersLink');
  if (usersLink) usersLink.style.display = 'none';
  if (mastersLink) mastersLink.style.display = 'none';
}

// ==================== START APP ====================
document.getElementById('userNameDisplay').textContent = currentUser.name || currentUser.username;
loadPage('dashboard');

// ==================== FINAL CLEANUP & STARTUP ====================

// Remove any old duplicate functions that may cause conflicts
// (This ensures no errors from previous long code)

window.renderDashboardStatusChart = renderDashboardStatusChart;
window.showDashboardIncidents = showDashboardIncidents;
window.showAddModal = showAddModal;
window.saveIncident = saveIncident;
window.closeModal = closeModal;
window.renderIncidents = renderIncidents;
window.renderMasters = renderMasters;
window.addMaster = addMaster;
window.deleteMaster = deleteMaster;
window.filterMasterItems = filterMasterItems;
window.renderUsers = renderUsers;
window.showAddUserModal = showAddUserModal;
window.renderReports = renderReports;
window.renderSettings = renderSettings;
window.logout = logout;
window.loadPage = loadPage;
window.generateIncidentNumber = generateIncidentNumber;

// Final Startup
document.getElementById('userNameDisplay').textContent = currentUser.name || currentUser.username || currentUser.username;

// Load Dashboard by default
loadPage('dashboard');

console.log("%cHOCCO Incident System loaded successfully with Red/Pink Theme", "color:#E30613; font-weight:bold; font-size:14px");


