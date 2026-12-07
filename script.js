document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;

  /* Feature 1: mobile menu toggle (DOM class change) */
  const nav = document.getElementById('nav');
  document.getElementById('menuBtn').addEventListener('click', () => nav.classList.toggle('open'));

  /* Highlight the current page link */
  document.querySelectorAll('#nav a').forEach(a => {
    if (a.getAttribute('href') === location.pathname.split('/').pop() || (a.getAttribute('href') === 'index.html' && page === 'home' && !location.pathname.split('/').pop())) a.classList.add('active');
  });

  /* Feature 2: dark mode toggle, remembered with localStorage */
  const themeBtn = document.getElementById('themeBtn');
  if (localStorage.getItem('theme') === 'dark') document.body.classList.add('dark');
  themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
  });

  /* Feature 3 (home): blood compatibility checker */
  const donors = { 'A+':['A+','A-','O+','O-'], 'A-':['A-','O-'], 'B+':['B+','B-','O+','O-'], 'B-':['B-','O-'],
    'AB+':['A+','A-','B+','B-','AB+','AB-','O+','O-'], 'AB-':['A-','B-','AB-','O-'], 'O+':['O+','O-'], 'O-':['O-'] };
  const myGroup = document.getElementById('myGroup');
  if (myGroup) myGroup.addEventListener('change', () => {
    const out = document.getElementById('compatResult');
    out.textContent = myGroup.value ? `You can receive blood from: ${donors[myGroup.value].join(', ')}` : 'Your result will appear here.';
  });

  /* Feature 4 (home): animated counters */
  document.querySelectorAll('[data-target]').forEach(el => {
    const target = +el.dataset.target; let n = 0;
    const step = Math.max(1, Math.ceil(target / 60));
    const t = setInterval(() => { n = Math.min(target, n + step); el.textContent = n; if (n === target) clearInterval(t); }, 25);
  });

  /* Feature 5 (find-blood): load XML, check it is well-formed, filter table */
  const body = document.getElementById('stockBody');
  if (body) {
    const status = document.getElementById('xmlStatus');
    const fGroup = document.getElementById('fGroup'), fCity = document.getElementById('fCity');
    let banks = [];
    fetch('data/blood-banks.xml').then(r => r.text()).then(text => {
      const xml = new DOMParser().parseFromString(text, 'application/xml');
      if (xml.querySelector('parsererror')) { status.textContent = 'XML file is NOT well-formed.'; status.className = 'bad'; return; }
      banks = [...xml.querySelectorAll('bank')].map(b => ({
        name: b.querySelector('name').textContent, city: b.querySelector('city').textContent,
        phone: b.querySelector('phone').textContent,
        stock: Object.fromEntries([...b.querySelectorAll('stock')].map(s => [s.getAttribute('group'), +s.textContent]))
      }));
      status.textContent = `XML loaded and well-formed. ${banks.length} centres found.`; status.className = 'ok';
      render();
    }).catch(() => { status.textContent = 'Could not load XML. Open the site with VS Code Live Server, not by double-clicking.'; status.className = 'bad'; });

    function render() {
      body.innerHTML = '';
      const city = fCity.value.trim().toLowerCase();
      const rows = banks.filter(b => b.city.toLowerCase().includes(city));
      if (!rows.length) { body.innerHTML = '<tr><td colspan="5">No centre found for that city.</td></tr>'; return; }
      rows.forEach(b => {
        const units = b.stock[fGroup.value];
        const tr = document.createElement('tr');
        [b.name, b.city, b.phone, units, units === 0 ? 'Out of stock' : units < 5 ? 'Low' : 'Available'].forEach((v, i) => {
          const td = document.createElement('td'); td.textContent = v;
          if (i === 4) td.className = units < 5 ? 'low' : 'good';
          tr.appendChild(td);
        });
        body.appendChild(tr);
      });
    }
    fGroup.addEventListener('change', render);
    fCity.addEventListener('input', render);
  }

  /* Form validation (donor form and contact form) */
  document.querySelectorAll('form[data-validate]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      let valid = true;
      form.querySelectorAll('[required]').forEach(f => {
        const msg = f.closest('.field').querySelector('.err');
        let error = '';
        if (f.type === 'checkbox') { if (!f.checked) error = 'Please tick this box.'; }
        else if (!f.value.trim()) error = 'This field is required.';
        else if (f.minLength > 0 && f.value.length < f.minLength) error = `Enter at least ${f.minLength} characters.`;
        else if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value)) error = 'Enter a valid email address.';
        else if (f.pattern && !new RegExp('^' + f.pattern + '$').test(f.value)) error = 'Enter a valid 10-digit mobile number.';
        else if (f.type === 'number' && (+f.value < +f.min || +f.value > +f.max)) error = `Enter a number from ${f.min} to ${f.max}.`;
        msg.textContent = error; f.classList.toggle('invalid', !!error);
        if (error) valid = false;
      });
      const out = form.querySelector('p[aria-live]');
      out.textContent = valid ? 'Thank you! Your details were submitted.' : '';
      if (valid) form.reset();
    });
  });

  /* Feature 6 (eligibility): rule-based checker */
  const eBtn = document.getElementById('eBtn');
  if (eBtn) eBtn.addEventListener('click', () => {
    const age = +document.getElementById('eAge').value, weight = +document.getElementById('eWeight').value;
    const days = +document.getElementById('eDays').value, well = document.getElementById('eWell').checked;
    const reasons = [];
    if (age < 18 || age > 65) reasons.push('Age must be between 18 and 65.');
    if (weight < 45) reasons.push('Weight must be at least 45 kg.');
    if (days < 90 && document.getElementById('eDays').value !== '') reasons.push('Wait at least 90 days between donations.');
    if (!well) reasons.push('You should feel healthy on the day.');
    const out = document.getElementById('eResult');
    if (!age || !weight) { out.textContent = 'Please enter your age and weight.'; out.className = 'bad'; return; }
    out.className = reasons.length ? 'bad' : 'ok';
    out.textContent = reasons.length ? 'Not eligible yet: ' + reasons.join(' ') : 'You look eligible. Visit a centre to donate.';
  });
});
