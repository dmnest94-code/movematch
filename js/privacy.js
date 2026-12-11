(() => {
  const contact = document.getElementById('privacy-contact');
  const email = window.MOVEMATCH_CONFIG?.email;
  if (!contact || !email) return;
  contact.href = 'mailto:' + email;
  contact.textContent = email;
})();
