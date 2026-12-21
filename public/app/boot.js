// Lets the page scripts wait for fb.js, which loads later as a module
window.NCP = new Promise((done) => { window.ncReady = done; });
// Hides the page until the visitor is known
window.gate = async () => {
  try {
    const result = await (await NCP).load();
    if (!result) { location.replace("/login" + location.hash); return new Promise(() => {}); }
    if (result.needsPassword) { location.replace("/login#password"); return new Promise(() => {}); }
    document.documentElement.classList.remove("wait");
    return result;
  } catch {
    document.documentElement.classList.remove("wait");
    document.body.innerHTML = '<p style="padding:60px 24px;text-align:center;font-size:20px">אין חיבור כרגע. בדוק את האינטרנט ורענן את הדף.</p>';
    return new Promise(() => {});
  }
};
