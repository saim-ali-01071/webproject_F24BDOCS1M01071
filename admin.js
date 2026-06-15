// Admin Panel JavaScript
// Room Rental Management System

const API_URL = 'http://localhost:3000';
const ROOMS_PER_PAGE = 8;

var allAdminRooms = [];
var filteredAdminRooms = [];
var adminPage = 1;
var currentEditId = null;
var roomToDelete = null;

// run when page loads
window.onload = function() {
    checkDarkMode();
    loadDashboard();
    loadAdminRooms();
};

// dark mode
function checkDarkMode() {
    var saved = localStorage.getItem('darkMode');
    if (saved === 'true') {
        document.body.classList.add('dark-mode');
        document.getElementById('darkBtn').textContent = '☀️ Light Mode';
    }
}

function toggleDarkMode() {
    var isDark = document.body.classList.contains('dark-mode');
    if (isDark) {
        document.body.classList.remove('dark-mode');
        localStorage.setItem('darkMode', 'false');
        document.getElementById('darkBtn').textContent = '🌙 Dark Mode';
    } else {
        document.body.classList.add('dark-mode');
        localStorage.setItem('darkMode', 'true');
        document.getElementById('darkBtn').textContent = '☀️ Light Mode';
    }
}

// tab switching
function showTab(tabName) {
    document.getElementById('tab-dashboard').style.display = 'none';
    document.getElementById('tab-rooms').style.display = 'none';
    document.getElementById('tab-bookings').style.display = 'none';

    document.getElementById('btn-dashboard').classList.remove('active');
    document.getElementById('btn-rooms').classList.remove('active');
    document.getElementById('btn-bookings').classList.remove('active');

    document.getElementById('tab-' + tabName).style.display = 'block';
    document.getElementById('btn-' + tabName).classList.add('active');

    // load inquiries fresh every time tab is opened
    if (tabName === 'bookings') {
        loadBookings();
    }
}

// load dashboard stats
async function loadDashboard() {
    try {
        var roomsRes = await fetch(API_URL + '/rooms');
        if (!roomsRes.ok) throw new Error('rooms error');
        var rooms = await roomsRes.json();

        var totalRooms = rooms.length;
        var availableRooms = 0;
        var occupiedRooms = 0;
        var totalRent = 0;

        for (var i = 0; i < rooms.length; i++) {
            if (rooms[i].available === true) {
                availableRooms++;
            } else {
                occupiedRooms++;
            }
            totalRent += rooms[i].rent;
        }

        var avgRent = totalRooms > 0 ? Math.round(totalRent / totalRooms) : 0;

        document.getElementById('statTotal').textContent = totalRooms;
        document.getElementById('statAvail').textContent = availableRooms;
        document.getElementById('statOccupied').textContent = occupiedRooms;
        document.getElementById('statAvgRent').textContent = avgRent.toLocaleString();

    } catch(error) {
        console.log('Rooms stats error: ' + error);
    }

    try {
        var bookingsRes = await fetch(API_URL + '/bookings');
        if (!bookingsRes.ok) throw new Error('bookings error');
        var bookings = await bookingsRes.json();

        document.getElementById('statBookings').textContent = bookings.length;

        if (bookings.length > 0) {
            var badge = document.getElementById('bookingBadge');
            badge.textContent = bookings.length;
            badge.style.display = 'inline';
        }

        showRecentBookings(bookings);

    } catch(error) {
        showRecentBookings([]);
        console.log('Inquiries error: ' + error);
    }
}

function showRecentBookings(bookings) {
    var container = document.getElementById('recentBookingsList');

    if (bookings.length === 0) {
        container.innerHTML = '<p class="text-muted">No bookings yet.</p>';
        return;
    }

    var recent = bookings.slice(-5).reverse();
    var html = '';

    for (var i = 0; i < recent.length; i++) {
        var bk = recent[i];
        html += '<div class="d-flex justify-content-between align-items-start py-2 border-bottom">';
        html += '<div>';
        html += '<div style="font-weight:600; font-size:14px;">' + bk.name + '</div>';
        html += '<div style="font-size:13px; color:#777;">' + bk.roomTitle + ' — Move-in: ' + bk.moveInDate + '</div>';
        html += '</div>';
        html += '<small class="text-muted">' + bk.bookedAt.split('T')[0] + '</small>';
        html += '</div>';
    }

    container.innerHTML = html;
}

// load rooms for admin table
async function loadAdminRooms() {
    try {
        var res = await fetch(API_URL + '/rooms');
        if (!res.ok) throw new Error('Error');
        allAdminRooms = await res.json();
        filterAdminRooms();
        document.getElementById('adminLoadingMsg').style.display = 'none';
        document.getElementById('adminRoomsSection').style.display = 'block';
    } catch(error) {
        document.getElementById('adminLoadingMsg').innerHTML = '<p class="text-danger">Failed to load rooms. Is JSON Server running on port 3000?</p>';
    }
}

function filterAdminRooms() {
    var searchText = document.getElementById('adminSearch').value.toLowerCase().trim();
    var city = document.getElementById('adminFilterCity').value;
    var sort = document.getElementById('adminSortRooms').value;

    filteredAdminRooms = allAdminRooms.filter(function(room) {
        var matchSearch = true;
        var matchCity = true;

        if (searchText !== '') {
            matchSearch = room.title.toLowerCase().includes(searchText) ||
                          room.address.toLowerCase().includes(searchText);
        }

        if (city !== '') {
            matchCity = room.city === city;
        }

        return matchSearch && matchCity;
    });

    if (sort === 'rent_asc') {
        filteredAdminRooms.sort(function(a, b) { return a.rent - b.rent; });
    } else if (sort === 'rent_desc') {
        filteredAdminRooms.sort(function(a, b) { return b.rent - a.rent; });
    } else if (sort === 'date_new') {
        filteredAdminRooms.sort(function(a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
    } else if (sort === 'date_old') {
        filteredAdminRooms.sort(function(a, b) { return new Date(a.createdAt) - new Date(b.createdAt); });
    }

    adminPage = 1;
    renderAdminTable();
}

function renderAdminTable() {
    var tbody = document.getElementById('adminRoomsBody');
    var totalPages = Math.ceil(filteredAdminRooms.length / ROOMS_PER_PAGE);
    var start = (adminPage - 1) * ROOMS_PER_PAGE;
    var pageRooms = filteredAdminRooms.slice(start, start + ROOMS_PER_PAGE);

    if (pageRooms.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">No rooms found.</td></tr>';
        document.getElementById('adminPagination').innerHTML = '';
        return;
    }

    var html = '';
    for (var i = 0; i < pageRooms.length; i++) {
        var room = pageRooms[i];
        var roomId = parseInt(room.id);
        var statusText = room.available
            ? '<span class="badge-available">Available</span>'
            : '<span class="badge-occupied">Occupied</span>';

        html += '<tr>';
        html += '<td>#' + roomId + '</td>';
        html += '<td><strong>' + room.title + '</strong><br><small class="text-muted">' + room.address + '</small></td>';
        html += '<td>' + room.city + '</td>';
        html += '<td><span class="badge-type">' + room.type + '</span></td>';
        html += '<td>PKR ' + room.rent.toLocaleString() + '</td>';
        html += '<td>' + statusText + '</td>';
        html += '<td>' + room.createdAt + '</td>';
        html += '<td>';
        html += '<button class="btn btn-sm btn-outline-primary me-1" data-id="' + room.id + '" onclick="openEditModal(this.dataset.id)" title="Edit"><i class="bi bi-pencil"></i></button>';
        html += '<button class="btn btn-sm btn-outline-danger" data-id="' + room.id + '" data-title="' + room.title.replace(/"/g, '') + '" onclick="confirmDelete(this.dataset.id, this.dataset.title)" title="Delete"><i class="bi bi-trash"></i></button>';
        html += '</td>';
        html += '</tr>';
    }

    tbody.innerHTML = html;
    renderAdminPagination(totalPages);
}

function renderAdminPagination(totalPages) {
    var ul = document.getElementById('adminPagination');
    if (totalPages <= 1) {
        ul.innerHTML = '';
        return;
    }

    var html = '';
    html += '<li class="page-item ' + (adminPage === 1 ? 'disabled' : '') + '">';
    html += '<a class="page-link" href="#" onclick="adminGoToPage(' + (adminPage - 1) + '); return false;">Prev</a></li>';

    for (var p = 1; p <= totalPages; p++) {
        html += '<li class="page-item ' + (p === adminPage ? 'active' : '') + '">';
        html += '<a class="page-link" href="#" onclick="adminGoToPage(' + p + '); return false;">' + p + '</a></li>';
    }

    html += '<li class="page-item ' + (adminPage === totalPages ? 'disabled' : '') + '">';
    html += '<a class="page-link" href="#" onclick="adminGoToPage(' + (adminPage + 1) + '); return false;">Next</a></li>';

    ul.innerHTML = html;
}

function adminGoToPage(page) {
    var totalPages = Math.ceil(filteredAdminRooms.length / ROOMS_PER_PAGE);
    if (page < 1 || page > totalPages) return;
    adminPage = page;
    renderAdminTable();
}

// open add room modal
function openAddModal() {
    currentEditId = null;
    document.getElementById('modalHeading').textContent = 'Add New Room';
    document.getElementById('saveBtn').textContent = 'Add Room';
    document.getElementById('roomForm').reset();
    clearValidation();
    var modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('roomModal'));
    modal.show();
}

// open edit room modal
async function openEditModal(id) {
    currentEditId = id;
    document.getElementById('modalHeading').textContent = 'Edit Room';
    document.getElementById('saveBtn').textContent = 'Update Room';
    clearValidation();

    try {
        // find room from already loaded list
        var room = null;
        for (var i = 0; i < allAdminRooms.length; i++) {
            if (String(allAdminRooms[i].id) === String(id)) {
                room = allAdminRooms[i];
                break;
            }
        }
        if (!room) throw new Error('Not found');

        document.getElementById('roomId').value = room.id;
        document.getElementById('fTitle').value = room.title;
        document.getElementById('fType').value = room.type;
        document.getElementById('fCity').value = room.city;
        document.getElementById('fRent').value = room.rent;
        document.getElementById('fAddress').value = room.address;
        document.getElementById('fDescription').value = room.description;
        document.getElementById('fFacilities').value = room.facilities.join(', ');
        document.getElementById('fAvailable').value = String(room.available);

        var modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('roomModal'));
        modal.show();

    } catch(error) {
        showAdminToast('Could not load room data.', 'danger');
    }
}

// save room (add or update)
async function saveRoom() {
    if (!validateRoomForm()) {
        return;
    }

    var saveBtn = document.getElementById('saveBtn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';

    var facilitiesInput = document.getElementById('fFacilities').value;
    var facilitiesList = [];
    if (facilitiesInput.trim() !== '') {
        var parts = facilitiesInput.split(',');
        for (var i = 0; i < parts.length; i++) {
            var f = parts[i].trim();
            if (f !== '') {
                facilitiesList.push(f);
            }
        }
    }

    var roomData = {
        title: document.getElementById('fTitle').value.trim(),
        type: document.getElementById('fType').value,
        city: document.getElementById('fCity').value,
        rent: parseInt(document.getElementById('fRent').value),
        address: document.getElementById('fAddress').value.trim(),
        description: document.getElementById('fDescription').value.trim(),
        facilities: facilitiesList,
        available: document.getElementById('fAvailable').value === 'true'
    };

    // add createdAt only when adding new room
    if (currentEditId === null) {
        var today = new Date();
        roomData.createdAt = today.toISOString().split('T')[0];
    }

    var url = API_URL + '/rooms';
    var method = 'POST';

    if (currentEditId !== null) {
        url = API_URL + '/rooms/' + currentEditId;
        method = 'PATCH';
    }

    try {
        var res = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(roomData)
        });

        if (!res.ok) {
            throw new Error('Save failed');
        }

        var modalEl = document.getElementById('roomModal');
        var modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
        modalInstance.hide();

        if (currentEditId !== null) {
            showAdminToast('Room updated successfully!', 'success');
        } else {
            showAdminToast('New room added successfully!', 'success');
        }

        await loadAdminRooms();
        await loadDashboard();

    } catch(error) {
        showAdminToast('Error saving room. Please try again.', 'danger');
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = currentEditId !== null ? 'Update Room' : 'Add Room';
    }
}

// validate room form
function validateRoomForm() {
    var isValid = true;

    var titleField = document.getElementById('fTitle');
    var typeField = document.getElementById('fType');
    var cityField = document.getElementById('fCity');
    var rentField = document.getElementById('fRent');
    var addressField = document.getElementById('fAddress');
    var descField = document.getElementById('fDescription');

    if (titleField.value.trim().length < 3) {
        titleField.classList.add('is-invalid');
        isValid = false;
    } else {
        titleField.classList.remove('is-invalid');
        titleField.classList.add('is-valid');
    }

    if (typeField.value === '') {
        typeField.classList.add('is-invalid');
        isValid = false;
    } else {
        typeField.classList.remove('is-invalid');
        typeField.classList.add('is-valid');
    }

    if (cityField.value === '') {
        cityField.classList.add('is-invalid');
        isValid = false;
    } else {
        cityField.classList.remove('is-invalid');
        cityField.classList.add('is-valid');
    }

    if (rentField.value === '' || parseInt(rentField.value) < 1000) {
        rentField.classList.add('is-invalid');
        isValid = false;
    } else {
        rentField.classList.remove('is-invalid');
        rentField.classList.add('is-valid');
    }

    if (addressField.value.trim().length < 5) {
        addressField.classList.add('is-invalid');
        isValid = false;
    } else {
        addressField.classList.remove('is-invalid');
        addressField.classList.add('is-valid');
    }

    if (descField.value.trim().length < 20) {
        descField.classList.add('is-invalid');
        isValid = false;
    } else {
        descField.classList.remove('is-invalid');
        descField.classList.add('is-valid');
    }

    return isValid;
}

function clearValidation() {
    var fields = document.querySelectorAll('#roomForm .is-valid, #roomForm .is-invalid');
    fields.forEach(function(f) {
        f.classList.remove('is-valid', 'is-invalid');
    });
}

// delete room confirmation
function confirmDelete(id, title) {
    roomToDelete = id;
    document.getElementById('deleteRoomName').textContent = title;
    var modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('deleteModal'));
    modal.show();

    document.getElementById('confirmDeleteBtn').onclick = function() {
        deleteRoom(id);
    };
}

async function deleteRoom(id) {
    var btn = document.getElementById('confirmDeleteBtn');
    btn.disabled = true;
    btn.textContent = 'Deleting...';

    try {
        var res = await fetch(API_URL + '/rooms/' + id, {
            method: 'DELETE'
        });

        if (!res.ok) {
            throw new Error('Delete failed');
        }

        var modalEl = document.getElementById('deleteModal');
        var modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
        modalInstance.hide();

        showAdminToast('Room deleted successfully.', 'success');
        await loadAdminRooms();
        await loadDashboard();

    } catch(error) {
        showAdminToast('Error deleting room. Try again.', 'danger');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-trash me-1"></i> Yes, Delete';
    }
}

// load bookings
async function loadBookings() {
    var container = document.getElementById('bookingsContainer');
    container.innerHTML = '<p class="text-muted">Loading...</p>';

    try {
        var res = await fetch(API_URL + '/bookings');
        if (!res.ok) throw new Error('Error');
        var bookings = await res.json();

        if (bookings.length === 0) {
            container.innerHTML = '<p class="text-muted">No bookings submitted yet.</p>';
            return;
        }

        var sorted = bookings.slice().reverse();
        var html = '';
        html += '<div class="table-responsive">';
        html += '<table class="table table-bordered admin-table">';
        html += '<thead><tr>';
        html += '<th>#</th><th>Name</th><th>Phone</th><th>Email</th><th>Room</th><th>Move-in</th><th>Message</th><th>Date</th><th>Delete</th>';
        html += '</tr></thead><tbody>';

        for (var i = 0; i < sorted.length; i++) {
            var bk = sorted[i];
            html += '<tr>';
            html += '<td>' + bk.id + '</td>';
            html += '<td><strong>' + bk.name + '</strong></td>';
            html += '<td>' + bk.phone + '</td>';
            html += '<td>' + bk.email + '</td>';
            html += '<td>' + bk.roomTitle + '<br><small class="text-muted">ID: #' + bk.roomId + '</small></td>';
            html += '<td>' + bk.moveInDate + '</td>';
            html += '<td style="max-width:180px; font-size:13px;">' + bk.message + '</td>';
            html += '<td style="font-size:12px;">' + bk.bookedAt.split('T')[0] + '</td>';
            html += '<td><button class="btn btn-sm btn-outline-danger" data-id="' + bk.id + '" onclick="deleteBooking(this.dataset.id)"><i class="bi bi-trash"></i></button></td>';
            html += '</tr>';
        }

        html += '</tbody></table></div>';
        container.innerHTML = html;

    } catch(error) {
        container.innerHTML = '<p class="text-danger">Could not load bookings. Make sure JSON Server is running on port 3000.</p>';
        console.log('loadBookings error: ' + error);
    }
}

async function deleteBooking(id) {
    var confirmed = confirm('Delete this booking?');
    if (!confirmed) return;

    try {
        var res = await fetch(API_URL + '/bookings/' + id, {
            method: 'DELETE'
        });

        if (!res.ok) throw new Error('Error');

        showAdminToast('Booking deleted.', 'success');
        loadBookings();
        loadDashboard();

    } catch(error) {
        showAdminToast('Could not delete booking.', 'danger');
    }
}

// toast
function showAdminToast(message, type) {
    var toastEl = document.getElementById('adminToast');
    var msgEl = document.getElementById('adminToastMsg');
    msgEl.textContent = message;
    toastEl.className = 'toast align-items-center border-0 text-bg-' + type;
    var toast = new bootstrap.Toast(toastEl, { delay: 4000 });
    toast.show();
}
