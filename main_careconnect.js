/* ============================================================
   CARE CONNECT — main.js
   Handles: mobile nav, dropdown, stat counters, form validation,
   toast messages, localStorage persistence, newsletter subscription,
   and MongoDB Atlas backend synchronization.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initNavAuth();
  initCounters();
  initForms();
  initNewsletter();
  initFooterYear();
});

/* ---------------- Mobile nav ---------------- */
function initNav() {

    const toggle = document.querySelector('.nav-toggle');
    const links = document.querySelector('.nav-links');

    if (!toggle || !links) return;


    /* =========================================
       HAMBURGER OPEN / CLOSE
       ========================================= */

    toggle.addEventListener('click', function (e) {

        e.stopPropagation();

        const isOpen = links.classList.toggle('open');

        toggle.setAttribute(
            'aria-expanded',
            isOpen ? 'true' : 'false'
        );

        toggle.setAttribute(
            'aria-label',
            isOpen ? 'close menu' : 'open menu'
        );
    });


    /* =========================================
       DONATE DROPDOWN ON MOBILE
       ========================================= */

    document
        .querySelectorAll('.has-dropdown > .dropdown-trigger')
        .forEach(trigger => {

            trigger.addEventListener('click', function (e) {

                if (window.innerWidth <= 900) {

                    e.preventDefault();

                    const parent =
                        trigger.closest('.has-dropdown');

                    parent.classList.toggle('open');
                }
            });
        });


    /* =========================================
       CLOSE MENU AFTER NORMAL LINK CLICK
       ========================================= */

    links.querySelectorAll('a').forEach(link => {

        link.addEventListener('click', function () {

            const parent =
                link.closest('.has-dropdown');

            /*
             * Don't close the menu when clicking
             * the Donate dropdown trigger.
             */
            if (
                window.innerWidth <= 900 &&
                !link.classList.contains('dropdown-trigger')
            ) {

                links.classList.remove('open');

                toggle.setAttribute(
                    'aria-expanded',
                    'false'
                );

                toggle.setAttribute(
                    'aria-label',
                    'open menu'
                );
            }
        });
    });


    /* =========================================
       CLICK OUTSIDE → CLOSE MENU
       ========================================= */

    document.addEventListener('click', function (e) {

        if (
            !links.contains(e.target) &&
            !toggle.contains(e.target)
        ) {

            links.classList.remove('open');

            toggle.setAttribute(
                'aria-expanded',
                'false'
            );

            toggle.setAttribute(
                'aria-label',
                'open menu'
            );
        }
    });


    /* =========================================
       WHEN SCREEN BECOMES DESKTOP
       RESET MOBILE MENU
       ========================================= */

    window.addEventListener('resize', function () {

        if (window.innerWidth > 900) {

            links.classList.remove('open');

            toggle.setAttribute(
                'aria-expanded',
                'false'
            );

            toggle.setAttribute(
                'aria-label',
                'open menu'
            );

            document
                .querySelectorAll('.has-dropdown')
                .forEach(item => {
                    item.classList.remove('open');
                });
        }
    });
}


/* ---------------- Role-Based Dynamic Navbar (Guest vs Logged In) ---------------- */
function initNavAuth() {
  const navLinks = document.querySelector('.nav-links');
  const navActions = document.querySelector('.nav-actions');
  if (!navLinks) return;

  // 1. Remove any old hardcoded multi-dashboard dropdown from the navbar
  const oldDashboards = navLinks.querySelectorAll('.has-dropdown');
  oldDashboards.forEach(drop => {
    const trigger = drop.querySelector('.dropdown-trigger');
    if (trigger && (trigger.textContent.includes('Dashboard') || trigger.textContent.includes('Dashboards'))) {
      drop.remove();
    }
  });

  // Remove any previously injected single dashboard links
  navLinks.querySelectorAll('.nav-auth-dashboard-link').forEach(el => el.remove());

  // Remove Volunteer link from navbar as requested
  navLinks.querySelectorAll('a[href*="volunteer.html"]').forEach(el => el.remove());

  // 2. Read currently logged-in user from localStorage
  const savedUserStr = localStorage.getItem('careconnect_user') || localStorage.getItem('careConnectUser');
  let user = null;
  if (savedUserStr) {
    try {
      user = JSON.parse(savedUserStr);
    } catch (e) {
      user = null;
    }
  }

  // 3. If NO user logged in (guest / everyone) -> DO NOT SHOW DASHBOARD! ONLY SHOW LOGIN BUTTON!
  if (!user || !user.role) {
    navLinks.querySelectorAll('.nav-auth-track-link').forEach(el => el.remove());

    const isAuthPage = window.location.pathname.endsWith('auth.html') || window.location.pathname.endsWith('login.html');
    if (navActions) {
      if (isAuthPage) {
        navActions.innerHTML = `
          <a href="index.html" class="btn btn-outline btn-sm">← Back to Home</a>
          <button class="nav-toggle" aria-label="open menu" aria-expanded="false">
            <span></span><span></span><span></span>
          </button>
        `;
        setupNavToggle(navActions, navLinks);
      } else {
        navActions.innerHTML = `
          <a href="auth.html" class="btn btn-primary btn-sm">Login</a>
          <button class="nav-toggle" aria-label="open menu" aria-expanded="false">
            <span></span><span></span><span></span>
          </button>
        `;
        setupNavToggle(navActions, navLinks);
      }
    }
    return;
  }

  // 4. USER IS LOGGED IN -> Show track.html in the navbar!
  let trackLink = navLinks.querySelector('a[href="track.html"], a[href="/track"], a[href*="track.html"]');
  if (!trackLink) {
    trackLink = document.createElement('a');
    trackLink.href = 'track.html';
    trackLink.className = 'nav-auth-track-link';
    trackLink.textContent = 'Track';
    trackLink.title = 'Live GPS Donation Tracking';

    // Insert before 'Contact Us' if present, or append to navLinks
    const contactLink = navLinks.querySelector('a[href*="contact.html"]');
    if (contactLink) {
      navLinks.insertBefore(trackLink, contactLink);
    } else {
      navLinks.appendChild(trackLink);
    }
  } else {
    trackLink.style.display = '';
    trackLink.textContent = 'Track';
    trackLink.title = 'Live GPS Donation Tracking';
  }

  // Highlight active if on track.html
  if (window.location.pathname.endsWith('track.html') || window.location.pathname.endsWith('/track')) {
    trackLink.classList.add('active');
  }

  // 5. USER IS LOGGED IN -> Show ONLY their specific role dashboard!
  let dashboardUrl = 'user-dashboard.html';
  let dashboardLabel = '🔵 Shelter Dashboard';
  let roleIcon = '🔵';
  let roleLabel = 'Shelter';
  let roleClass = 'role-user';

  if (user.role === 'admin') {
    dashboardUrl = 'admin-dashboard.html';
    dashboardLabel = '🟣 Admin Dashboard';
    roleIcon = '🟣';
    roleLabel = 'Admin';
    roleClass = 'role-admin';
  } else if (user.role === 'donor') {
    dashboardUrl = 'donor-dashboard.html';
    dashboardLabel = '🟢 Donor Dashboard';
    roleIcon = '🟢';
    roleLabel = 'Donor';
    roleClass = 'role-donor';
  } else if (user.role === 'volunteer') {
    dashboardUrl = 'volunteer-dashboard.html';
    dashboardLabel = '🟡 Volunteer Dashboard';
    roleIcon = '🟡';
    roleLabel = 'Volunteer';
    roleClass = 'role-volunteer';
  } else {
    dashboardUrl = 'user-dashboard.html';
    dashboardLabel = '🔵 Shelter Dashboard';
    roleIcon = '🔵';
    roleLabel = 'Shelter';
    roleClass = 'role-user';
  }

  // Update nav actions to show modern user chip and polished Logout button
  if (navActions) {
    const rawName = (user.name || roleLabel).trim();
    const firstName = rawName.split(' ')[0] || roleLabel;

    navActions.innerHTML = `
      <a href="${dashboardUrl}" class="nav-user-chip ${roleClass}" title="Go to ${roleLabel} Dashboard">
        <span class="user-chip-avatar">${roleIcon}</span>
        <span class="user-chip-name">${escapeNavHtml(firstName)}</span>
        <span class="user-chip-role">${roleLabel}</span>
      </a>
      <button onclick="careConnectLogout()" class="nav-btn-logout" title="Sign out of your account">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
        <span>Logout</span>
      </button>
      <button class="nav-toggle" aria-label="open menu" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    `;
    setupNavToggle(navActions, navLinks);
  }
}

function setupNavToggle(navActions, navLinks) {
  const toggle = navActions.querySelector('.nav-toggle');
  if (!toggle) return;
  toggle.addEventListener('click', function (e) {
    e.stopPropagation();
    const isOpen = navLinks.classList.toggle('open');
    toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
}

function careConnectLogout() {
  localStorage.removeItem('careconnect_user');
  localStorage.removeItem('careConnectUser');
  window.location.href = 'index.html';
}

function escapeNavHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/* ---------------- Animated stat counters ---------------- */
function initCounters(){
  const counters = document.querySelectorAll('[data-count]');
  if (!counters.length) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const animate = (el) => {
    const target = parseInt(el.dataset.count, 10);
    const suffix = el.dataset.suffix || '';

    if (prefersReducedMotion){
      el.textContent = target.toLocaleString() + suffix;
      return;
    }

    const duration = 1400;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const value = Math.floor(eased * target);
      el.textContent = value.toLocaleString() + suffix;
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target.toLocaleString() + suffix;
    };
    requestAnimationFrame(step);
  };

  if (!('IntersectionObserver' in window)){
    counters.forEach(animate);
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting){
        animate(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });

  counters.forEach(el => observer.observe(el));
}

/* ---------------- Form validation + storage ---------------- */
function initForms(){
  document.querySelectorAll('form[data-validate]').forEach(form => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const valid = validateForm(form);
      if (!valid) return;

      const data = collectFormData(form);
      const storeKey = form.dataset.storeKey || 'careconnect_submissions';
      saveSubmission(storeKey, data);

      const successMsg = form.dataset.successMessage || 'Thank you! Your submission has been received.';
      showToast(successMsg);
      form.reset();
      form.querySelectorAll('.field.error').forEach(f => f.classList.remove('error'));
    });
  });
}

function validateForm(form){
  let isValid = true;
  const fields = form.querySelectorAll('[required]');

  fields.forEach(field => {
    const wrapper = field.closest('.field') || field;
    let fieldValid = true;

    if (field.type === 'checkbox'){
      fieldValid = field.checked;
    } else if (field.type === 'email'){
      fieldValid = field.value.trim() !== '' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim());
    } else if (field.type === 'tel'){
      fieldValid = field.value.trim() !== '' && /^[0-9+\-\s()]{7,}$/.test(field.value.trim());
    } else {
      fieldValid = field.value.trim() !== '';
    }

    wrapper.classList.toggle('error', !fieldValid);
    field.setAttribute('aria-invalid', String(!fieldValid));
    if (!fieldValid) isValid = false;
  });

  if (!isValid){
    const firstError = form.querySelector('.field.error, [aria-invalid="true"]');
    if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return isValid;
}

function collectFormData(form){
  const formData = new FormData(form);
  const obj = {};
  formData.forEach((value, key) => {
    if (obj[key]){
      obj[key] = Array.isArray(obj[key]) ? [...obj[key], value] : [obj[key], value];
    } else {
      obj[key] = value;
    }
  });
  obj.submittedAt = new Date().toISOString();
  return obj;
}

function saveSubmission(key, data){
  try{
    const existing = JSON.parse(localStorage.getItem(key)) || [];
    existing.push(data);
    localStorage.setItem(key, JSON.stringify(existing));
  }catch(err){
    console.warn('Could not save to localStorage:', err);
  }

  // Sync to MongoDB via Care Connect backend
  fetch('/api/submissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ storeKey: key, data })
  }).catch(err => {
    console.info('Backend API offline, saved to localStorage only:', err.message);
  });
}

/* ---------------- Newsletter handling ---------------- */
function initNewsletter(){
  const form = document.getElementById('newsletterForm');
  const msgEl = document.getElementById('newsletterMessage');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const emailInput = document.getElementById('email') || form.querySelector('input[type="email"]');
    if (!emailInput || !emailInput.value.trim()) return;

    const email = emailInput.value.trim();
    if (msgEl) {
      msgEl.textContent = 'Subscribing...';
      msgEl.style.color = '#64748b';
    }

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (msgEl) {
          msgEl.textContent = data.message || 'Subscribed successfully!';
          msgEl.style.color = '#16a34a';
        }
        showToast(data.message || 'Subscribed successfully!');
        form.reset();
      } else {
        throw new Error(data.error || 'Subscription failed');
      }
    } catch (err) {
      saveSubmission('careconnect_newsletter', { email, submittedAt: new Date().toISOString() });
      if (msgEl) {
        msgEl.textContent = 'Thank you for subscribing!';
        msgEl.style.color = '#16a34a';
      }
      showToast('Thank you for subscribing!');
      form.reset();
    }
  });
}

/* ---------------- Toast ---------------- */
function showToast(message){
  let toast = document.querySelector('.toast');
  if (!toast){
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M20 6 9 17l-5-5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span class="toast-text"></span>`;
    document.body.appendChild(toast);
  }
  toast.querySelector('.toast-text').textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3800);
}

/* ---------------- Footer year ---------------- */
function initFooterYear(){
  const el = document.getElementById('year');
  if (el) el.textContent = new Date().getFullYear();
}

/* ============================================================
   CARE CONNECT — LIVE DELIVERY DEMO
   ============================================================ */

document.addEventListener("DOMContentLoaded", function () {

    const driver =
        document.getElementById("driverMarker");

    const button =
        document.getElementById("simulateDelivery");

    const eta =
        document.getElementById("eta");

    const distance =
        document.getElementById("distance");


    if (!driver || !button) {
        return;
    }


    let running = false;


    button.addEventListener("click", function () {

        if (running) {
            return;
        }

        running = true;

        button.textContent =
            "Delivery in Progress...";


        const positions = [

            {
                left: "46%",
                top: "47%",
                eta: "18 min",
                distance: "4.2 km"
            },

            {
                left: "51%",
                top: "43%",
                eta: "15 min",
                distance: "3.5 km"
            },

            {
                left: "57%",
                top: "38%",
                eta: "12 min",
                distance: "2.8 km"
            },

            {
                left: "63%",
                top: "33%",
                eta: "9 min",
                distance: "2.1 km"
            },

            {
                left: "69%",
                top: "28%",
                eta: "5 min",
                distance: "1.1 km"
            },

            {
                left: "76%",
                top: "23%",
                eta: "1 min",
                distance: "0.2 km"
            }

        ];


        let step = 0;


        const moveDriver = setInterval(function () {

            if (step >= positions.length) {

                clearInterval(moveDriver);

                button.textContent =
                    "✓ Donation Delivered";

                eta.textContent =
                    "Delivered";

                distance.textContent =
                    "0.0 km";

                const stepWay = document.getElementById("stepOnTheWay");
                const stepDone = document.getElementById("stepDelivered");
                const pill = document.getElementById("pillStatus");
                const liveStatus = document.getElementById("liveStatusText");

                if (stepWay) {
                    stepWay.classList.remove("active");
                    stepWay.classList.add("completed");
                }
                if (stepDone) {
                    stepDone.classList.add("active", "completed");
                }
                if (pill) {
                    pill.innerHTML = '<span class="status-dot" style="background:#16a34a;"></span> DELIVERED';
                    pill.style.background = '#dcfce7';
                    pill.style.color = '#15803d';
                }
                if (liveStatus) {
                    liveStatus.innerHTML = '🟢 Arrived & Handed Over to Shelter';
                }

                running = false;

                return;
            }


            const position =
                positions[step];


            driver.style.left =
                position.left;

            driver.style.top =
                position.top;


            eta.textContent =
                position.eta;


            distance.textContent =
                position.distance;


            step++;

        }, 1500);

    });

});

/* ============================================================
   GLOBAL LIVE TRACKING MODAL CONTROLLER
   ============================================================ */

function openTrackingModal(donationId) {
    const modal = document.getElementById('trackingModal');
    if (!modal) {
        window.location.href = 'track.html' + (donationId ? '?id=' + encodeURIComponent(donationId) : '');
        return;
    }
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    if (donationId && typeof setModalTrackId === 'function') {
        setModalTrackId(donationId);
    }
}

function closeTrackingModal() {
    const modal = document.getElementById('trackingModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = '';
    }
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeTrackingModal();
    }
});

let modalSimRunning = false;
function startModalSimulation() {
    if (modalSimRunning) return;
    const driver = document.getElementById("modalDriverMarker");
    const button = document.getElementById("modalSimulateDelivery");
    const eta = document.getElementById("modalEta");
    const distance = document.getElementById("modalDistance");
    const pill = document.getElementById("modalPillStatus");
    const liveStatus = document.getElementById("modalLiveStatusText");
    const stepWay = document.getElementById("modalStepOnTheWay");
    const stepDone = document.getElementById("modalStepDelivered");

    if (!driver || !button) return;
    modalSimRunning = true;
    button.textContent = "Delivery in Progress...";

    const positions = [
        { left: "46%", top: "47%", eta: "18 min", distance: "4.2 km" },
        { left: "51%", top: "43%", eta: "15 min", distance: "3.5 km" },
        { left: "57%", top: "38%", eta: "12 min", distance: "2.8 km" },
        { left: "63%", top: "33%", eta: "9 min", distance: "2.1 km" },
        { left: "69%", top: "28%", eta: "5 min", distance: "1.1 km" },
        { left: "76%", top: "23%", eta: "1 min", distance: "0.2 km" }
    ];

    let step = 0;
    const timer = setInterval(() => {
        if (step >= positions.length) {
            clearInterval(timer);
            button.textContent = "✓ Donation Delivered";
            if (eta) eta.textContent = "Delivered";
            if (distance) distance.textContent = "0.0 km";
            if (stepWay) {
                stepWay.classList.remove("active");
                stepWay.classList.add("completed");
            }
            if (stepDone) {
                stepDone.classList.add("active", "completed");
            }
            if (pill) {
                pill.innerHTML = '<span class="status-dot" style="background:#16a34a;"></span> DELIVERED';
                pill.style.background = '#dcfce7';
                pill.style.color = '#15803d';
            }
            if (liveStatus) {
                liveStatus.innerHTML = '🟢 Arrived & Handed Over to Shelter';
            }
            modalSimRunning = false;
            return;
        }
        const pos = positions[step];
        driver.style.left = pos.left;
        driver.style.top = pos.top;
        if (eta) eta.textContent = pos.eta;
        if (distance) distance.textContent = pos.distance;
        step++;
    }, 1200);
}

function setModalTrackId(id) {
    const input = document.getElementById('modalTrackIdInput');
    if (input) {
        input.value = id;
        handleModalSearchTrack(new Event('submit'));
    }
}

function handleModalSearchTrack(e) {
    if (e && e.preventDefault) e.preventDefault();
    const input = document.getElementById('modalTrackIdInput');
    const id = input ? input.value.trim() : '#CC1025';
    const displayId = document.getElementById('modalDisplayDonationId');
    const desc = document.getElementById('modalDisplayDonationDesc');
    const shelter = document.getElementById('modalShelterLabel');

    if (id.includes('1048')) {
        if (displayId) displayId.textContent = 'Donation #CC1048';
        if (desc) desc.textContent = 'Winter Clothes • 24 Jackets & Sweaters';
        if (shelter) shelter.textContent = 'Naba Nir Old Age Home';
    } else if (id.includes('1072')) {
        if (displayId) displayId.textContent = 'Donation #CC1072';
        if (desc) desc.textContent = 'Cooked Food • 40 Vegetarian Thalis';
        if (shelter) shelter.textContent = 'Mother Teresa Care Centre';
    } else {
        if (displayId) displayId.textContent = id || 'Donation #CC1025';
        if (desc) desc.textContent = 'Food donation • 50 meal boxes';
        if (shelter) shelter.textContent = "Sunrise Children's Home";
    }
}