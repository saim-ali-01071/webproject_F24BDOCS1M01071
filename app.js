// Room Rental System - User Panel
// app.js

const API_URL = 'http://localhost:3000';
const PER_PAGE = 6;

var allRooms = [];
var filteredRooms = [];
var currentPage = 1;
var searchTimer;

// run when page loads
window.onload = function() {
    checkDarkMode();
    loadRooms();
    setMinDate();

    // add event listeners for filters
    document.getElementById('filterType').addEventListener('change', applyFilters);
    document.getElementById('filterCity').addEventListener('change', applyFilters);
    document.getElementById('filterPrice').addEventListener('change', applyFilters);
    document.getElementById('filterAvail').addEventListener('change', applyFilters);
    document.getElementById('sortRooms').addEventListener('change', applyFilters);

    // search with debounce
    document.getElementById('searchInput').addEventListener('input', function() {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(applyFilters, 350);
    });

    // booking form submit
    document.getElementById('bookingForm').addEventListener('submit', submitBooking);

    // auto fill room name when user types room id
    document.getElementById('bkRoomId').addEventListener('change', function() {
        var roomId = parseInt(this.value);
        if (roomId > 0) {
            getRoomTitle(roomId);
        }
    });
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

// fetch all rooms from json server
async function loadRooms() {
    showLoading();
    try {
        var response = await fetch(API_URL + '/rooms');
        if (!response.ok) {
            throw new Error('Server error');
        }
        allRooms = await response.json();
        applyFilters();
    } catch (error) {
        showError();
        console.log('Error loading rooms: ' + error);
    }
}

// filter rooms based on selected options
function applyFilters() {
    var searchText = document.getElementById('searchInput').value.toLowerCase().trim();
    var selectedType = document.getElementById('filterType').value;
    var selectedCity = document.getElementById('filterCity').value;
    var maxPrice = document.getElementById('filterPrice').value;
    var availStatus = document.getElementById('filterAvail').value;
    var sortOption = document.getElementById('sortRooms').value;

    filteredRooms = allRooms.filter(function(room) {
        var matchSearch = true;
        var matchType = true;
        var matchCity = true;
        var matchPrice = true;
        var matchAvail = true;

        if (searchText != '') {
            matchSearch = room.title.toLowerCase().includes(searchText) ||
                          room.city.toLowerCase().includes(searchText) ||
                          room.address.toLowerCase().includes(searchText);
        }

        if (selectedType != '') {
            matchType = room.type === selectedType;
        }

        if (selectedCity != '') {
            matchCity = room.city === selectedCity;
        }

        if (maxPrice != '') {
            matchPrice = room.rent <= parseInt(maxPrice);
        }

        if (availStatus != '') {
            matchAvail = String(room.available) === availStatus;
        }

        return matchSearch && matchType && matchCity && matchPrice && matchAvail;
    });

    // sorting
    if (sortOption === 'rent_asc') {
        filteredRooms.sort(function(a, b) { return a.rent - b.rent; });
    } else if (sortOption === 'rent_desc') {
        filteredRooms.sort(function(a, b) { return b.rent - a.rent; });
    } else if (sortOption === 'date_new') {
        filteredRooms.sort(function(a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
    } else if (sortOption === 'date_old') {
        filteredRooms.sort(function(a, b) { return new Date(a.createdAt) - new Date(b.createdAt); });
    }

    currentPage = 1;
    showRooms();
}

function resetFilters() {
    document.getElementById('filterType').value = '';
    document.getElementById('filterCity').value = '';
    document.getElementById('filterPrice').value = '';
    document.getElementById('filterAvail').value = '';
    document.getElementById('sortRooms').value = '';
    document.getElementById('searchInput').value = '';
    applyFilters();
}

// show rooms on the page
function showRooms() {
    var grid = document.getElementById('roomsGrid');
    var emptyBox = document.getElementById('emptyState');
    var paginationDiv = document.getElementById('paginationWrapper');
    var resultsInfo = document.getElementById('resultsInfo');

    document.getElementById('loadingState').style.display = 'none';
    document.getElementById('errorState').style.display = 'none';

    if (filteredRooms.length === 0) {
        grid.style.display = 'none';
        emptyBox.style.display = 'block';
        paginationDiv.style.display = 'none';
        resultsInfo.textContent = '0 rooms found';
        return;
    }

    emptyBox.style.display = 'none';

    var totalPages = Math.ceil(filteredRooms.length / PER_PAGE);
    var startIndex = (currentPage - 1) * PER_PAGE;
    var endIndex = startIndex + PER_PAGE;
    var pageRooms = filteredRooms.slice(startIndex, endIndex);

    var end = Math.min(endIndex, filteredRooms.length);
    resultsInfo.textContent = 'Showing ' + (startIndex + 1) + ' to ' + end + ' of ' + filteredRooms.length + ' rooms';

    var html = '';
    for (var i = 0; i < pageRooms.length; i++) {
        html += buildRoomCard(pageRooms[i]);
    }

    grid.innerHTML = html;
    grid.style.display = 'flex';
    grid.className = 'row';

    // show pagination
    if (totalPages > 1) {
        paginationDiv.style.display = 'flex';
        buildPagination(totalPages);
    } else {
        paginationDiv.style.display = 'none';
    }
}

// build one room card HTML
function buildRoomCard(room) {
    var statusBadge = '';
    if (room.available) {
        statusBadge = '<span class="badge-available">✓ Available</span>';
    } else {
        statusBadge = '<span class="badge-occupied">✗ Occupied</span>';
    }

    var facilitiesHtml = '';
    for (var i = 0; i < room.facilities.length && i < 4; i++) {
        facilitiesHtml += '<span class="facility-tag">' + room.facilities[i] + '</span>';
    }
    if (room.facilities.length > 4) {
        facilitiesHtml += '<span class="facility-tag">+' + (room.facilities.length - 4) + ' more</span>';
    }

    var btnText = room.available ? 'Book Now' : 'Not Available';
    var btnClass = room.available ? 'btn btn-primary btn-sm w-100 mt-2' : 'btn btn-secondary btn-sm w-100 mt-2';
    var btnDisabled = room.available ? '' : 'disabled';

    var card = '<div class="col-md-6 col-lg-4 mb-3">';
    card += '<div class="room-card h-100">';
    card += '<div class="room-card-body">';
    card += '<div class="mb-2">';
    card += '<span class="badge-type me-1">' + room.type + '</span>';
    card += statusBadge;
    card += '</div>';
    card += '<div class="room-title">' + room.title + '</div>';
    card += '<div class="room-city"><i class="bi bi-geo-alt-fill me-1"></i>' + room.address + '</div>';
    card += '<div class="room-rent">PKR ' + room.rent.toLocaleString() + ' <small>/ month</small></div>';
    card += '<div class="room-desc">' + room.description + '</div>';
    card += '<div class="mb-2">' + facilitiesHtml + '</div>';
    card += '<button class="' + btnClass + '" ' + btnDisabled + ' onclick="fillBooking(' + room.id + ', \'' + room.title.replace(/'/g, '') + '\')">';
    card += '<i class="bi bi-calendar-check me-1"></i>' + btnText;
    card += '</button>';
    card += '<p class="text-muted mt-1 mb-0" style="font-size:12px;">Room ID: #' + room.id + ' | Listed: ' + room.createdAt + '</p>';
    card += '</div>';
    card += '</div>';
    card += '</div>';

    return card;
}

// pagination
function buildPagination(totalPages) {
    var ul = document.getElementById('pagination');
    var html = '';

    html += '<li class="page-item ' + (currentPage === 1 ? 'disabled' : '') + '">';
    html += '<a class="page-link" href="#rooms-section" onclick="goToPage(' + (currentPage - 1) + ')">Prev</a></li>';

    for (var p = 1; p <= totalPages; p++) {
        html += '<li class="page-item ' + (p === currentPage ? 'active' : '') + '">';
        html += '<a class="page-link" href="#rooms-section" onclick="goToPage(' + p + ')">' + p + '</a></li>';
    }

    html += '<li class="page-item ' + (currentPage === totalPages ? 'disabled' : '') + '">';
    html += '<a class="page-link" href="#rooms-section" onclick="goToPage(' + (currentPage + 1) + ')">Next</a></li>';

    ul.innerHTML = html;
}

function goToPage(page) {
    var totalPages = Math.ceil(filteredRooms.length / PER_PAGE);
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    showRooms();
}

// auto fill room name from room ID
async function getRoomTitle(roomId) {
    try {
        var res = await fetch(API_URL + '/rooms/' + roomId);
        if (res.ok) {
            var room = await res.json();
            document.getElementById('bkRoomTitle').value = room.title;
        } else {
            document.getElementById('bkRoomTitle').value = 'Room not found';
        }
    } catch(e) {
        document.getElementById('bkRoomTitle').value = '';
    }
}

// fill booking form from room card button
function fillBooking(id, title) {
    document.getElementById('bkRoomId').value = id;
    document.getElementById('bkRoomTitle').value = title;
    document.getElementById('booking-section').scrollIntoView({ behavior: 'smooth' });
}

// submit booking form
async function submitBooking(e) {
    e.preventDefault();

    if (!validateForm()) {
        return;
    }

    var submitBtn = document.getElementById('submitBtn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Booking...';

    var roomId = parseInt(document.getElementById('bkRoomId').value);
    var roomTitle = document.getElementById('bkRoomTitle').value;

    if (roomTitle === '' || roomTitle === 'Room not found') {
        roomTitle = 'Room #' + roomId;
    }

    var bookingData = {
        name: document.getElementById('bkName').value.trim(),
        email: document.getElementById('bkEmail').value.trim(),
        phone: document.getElementById('bkPhone').value.trim(),
        roomId: roomId,
        roomTitle: roomTitle,
        moveInDate: document.getElementById('bkMoveIn').value,
        message: document.getElementById('bkMessage').value.trim(),
        bookedAt: new Date().toISOString()
    };

    try {
        var res = await fetch(API_URL + '/bookings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bookingData)
        });

        if (!res.ok) {
            throw new Error('Booking POST failed: ' + res.status);
        }

        // mark room as occupied - don't let this failure block success message
        try {
            await fetch(API_URL + '/rooms/' + roomId, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ available: false })
            });
        } catch(patchErr) {
            console.warn('Could not update room status:', patchErr);
        }

        showToast('Room booked successfully! We will contact you soon.', 'success');
        resetForm();
        loadRooms();

    } catch(error) {
        console.error('Booking error:', error);
        if (error.message.includes('Failed to fetch')) {
            showToast('Cannot connect to server. Make sure JSON Server is running on port 3000.', 'danger');
        } else {
            showToast('Booking failed: ' + error.message, 'danger');
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="bi bi-calendar-check me-1"></i> Book Now';
    }
}

// form validation
function validateForm() {
    var isValid = true;

    var nameField = document.getElementById('bkName');
    var emailField = document.getElementById('bkEmail');
    var phoneField = document.getElementById('bkPhone');
    var roomIdField = document.getElementById('bkRoomId');
    var moveInField = document.getElementById('bkMoveIn');
    var messageField = document.getElementById('bkMessage');

    // check name
    if (nameField.value.trim().length < 3) {
        nameField.classList.add('is-invalid');
        nameField.classList.remove('is-valid');
        isValid = false;
    } else {
        nameField.classList.remove('is-invalid');
        nameField.classList.add('is-valid');
    }

    // check email
    var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailField.value.trim())) {
        emailField.classList.add('is-invalid');
        emailField.classList.remove('is-valid');
        isValid = false;
    } else {
        emailField.classList.remove('is-invalid');
        emailField.classList.add('is-valid');
    }

    // check phone - Pakistani number
    var phoneRegex = /^03[0-9]{9}$/;
    if (!phoneRegex.test(phoneField.value.trim())) {
        phoneField.classList.add('is-invalid');
        phoneField.classList.remove('is-valid');
        isValid = false;
    } else {
        phoneField.classList.remove('is-invalid');
        phoneField.classList.add('is-valid');
    }

    // check room id
    if (parseInt(roomIdField.value) < 1 || roomIdField.value === '') {
        roomIdField.classList.add('is-invalid');
        roomIdField.classList.remove('is-valid');
        isValid = false;
    } else {
        roomIdField.classList.remove('is-invalid');
        roomIdField.classList.add('is-valid');
    }

    // check move in date
    var today = new Date().toISOString().split('T')[0];
    if (moveInField.value === '' || moveInField.value < today) {
        moveInField.classList.add('is-invalid');
        moveInField.classList.remove('is-valid');
        isValid = false;
    } else {
        moveInField.classList.remove('is-invalid');
        moveInField.classList.add('is-valid');
    }

    // check message
    if (messageField.value.trim().length < 10) {
        messageField.classList.add('is-invalid');
        messageField.classList.remove('is-valid');
        isValid = false;
    } else {
        messageField.classList.remove('is-invalid');
        messageField.classList.add('is-valid');
    }

    return isValid;
}

function resetForm() {
    document.getElementById('bookingForm').reset();
    var fields = document.querySelectorAll('.is-valid, .is-invalid');
    fields.forEach(function(f) {
        f.classList.remove('is-valid', 'is-invalid');
    });
}

function setMinDate() {
    var today = new Date().toISOString().split('T')[0];
    document.getElementById('bkMoveIn').min = today;
}

// loading / error helpers
function showLoading() {
    document.getElementById('loadingState').style.display = 'block';
    document.getElementById('errorState').style.display = 'none';
    document.getElementById('roomsGrid').style.display = 'none';
    document.getElementById('emptyState').style.display = 'none';
    document.getElementById('paginationWrapper').style.display = 'none';
    document.getElementById('resultsInfo').textContent = 'Loading please wait...';
}

function showError() {
    document.getElementById('loadingState').style.display = 'none';
    document.getElementById('errorState').style.display = 'block';
    document.getElementById('roomsGrid').style.display = 'none';
    document.getElementById('resultsInfo').textContent = 'Error loading rooms';
}

// toast notification
function showToast(message, type) {
    var toastEl = document.getElementById('myToast');
    var toastMsg = document.getElementById('toastMsg');
    toastMsg.textContent = message;
    toastEl.className = 'toast align-items-center border-0 text-bg-' + type;
    var toast = new bootstrap.Toast(toastEl, { delay: 4000 });
    toast.show();
}
