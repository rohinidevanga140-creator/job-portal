document.addEventListener('DOMContentLoaded', () => {
  initLayout('contact');

  document.getElementById('contactForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('contactAlert');
    alertBox.innerHTML = '';

    try {
      const payload = {
        name: document.getElementById('cName').value.trim(),
        phone: document.getElementById('cPhone').value.trim(),
        email: document.getElementById('cEmail').value.trim(),
        subject: document.getElementById('cSubject').value.trim(),
        message: document.getElementById('cMessage').value.trim()
      };
      const res = await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      alertBox.innerHTML = `<div class="alert alert-success">${escapeHtml(res.message)}</div>`;
      e.target.reset();
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    }
  });
});
