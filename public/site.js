'use strict';

const $ = (selector) => document.querySelector(selector);
const prefersStill = window.matchMedia?.('(prefers-reduced-motion: reduce)');
const motionAllowed = () => !prefersStill?.matches;

function initNavigation() {
  const header = $('header');
  const menu = $('#menu');
  const burger = $('#burger');
  const links = [...menu.querySelectorAll('a')];
  const sections = [...links.map((a) => $(a.hash)), $('#contact')];
  let active = null;
  let scheduled = false;

  function toggleMenu(show) {
    burger.setAttribute('aria-expanded', String(show));
    burger.setAttribute('aria-label', show ? 'Fermer le menu' : 'Ouvrir le menu');
    menu.classList.toggle('open', show);
  }
  burger.addEventListener('click', () => {
    const opening = !menu.classList.contains('open');
    toggleMenu(opening);
    if (opening) links[0].focus({ preventScroll: true });
  });
  document.addEventListener('click', (event) => {
    if (menu.classList.contains('open') && !burger.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
      toggleMenu(false);
      burger.focus();
    }
  });
  header.addEventListener('focusout', (event) => {
    if (!header.contains(event.relatedTarget) && menu.classList.contains('open')) toggleMenu(false);
  });
  function highlight() {
    scheduled = false;
    const offset = header.offsetHeight + 65;
    const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let current = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= offset) current = i;
    });
    if (atBottom || current === links.length) current = -1;
    header.classList.toggle('shadow', scrollY > 8);
    if (active === current) return;
    active = current;
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function scheduleHighlight() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(highlight);
  }
  window.addEventListener('scroll', scheduleHighlight, { passive: true });
  window.addEventListener('resize', scheduleHighlight);
  window.addEventListener('pageshow', scheduleHighlight);
  highlight();
}

// La photo en place reste visible pendant le décodage de la suivante.
function initGallery() {
  const figure = $('.gallery figure');
  const buttons = [...document.querySelectorAll('.gallery-list button')];
  const caption = figure.querySelector('figcaption');
  let pending = null;
  async function select(button) {
    pending?.remove();
    pending = null;
    figure.removeAttribute('aria-busy');
    const current = figure.querySelector('picture');
    if (button.getAttribute('aria-pressed') === 'true') {
      caption.textContent = button.getAttribute('aria-label');
      return;
    }

    const name = button.dataset.photo;
    const srcset = (ext) =>
      [480, 800, 1280].map((w) => 'photos/' + name + '-' + w + '.' + ext + ' ' + w + 'w').join(', ');
    const next = document.createElement('picture');
    const source = document.createElement('source');
    const image = document.createElement('img');
    next.className = 'pending';
    next.setAttribute('aria-hidden', 'true');
    source.type = 'image/avif';
    source.sizes = image.sizes = current.querySelector('img').sizes;
    source.srcset = srcset('avif');
    next.append(source, image);
    image.alt = button.querySelector('img').alt;
    image.width = 1280;
    image.height = 960;
    image.decoding = 'async';
    image.srcset = srcset('webp');
    image.src = 'photos/' + name + '-800.webp';
    figure.setAttribute('aria-busy', 'true');
    pending = next;
    current.before(next);
    try {
      await image.decode?.();
    } catch {
      if (pending !== next) return;
      pending = null;
      next.remove();
      figure.removeAttribute('aria-busy');
      caption.textContent = 'Photo indisponible. Réessayez.';
      return;
    }
    if (pending !== next) return;
    pending = null;
    current.remove();
    next.classList.remove('pending');
    next.removeAttribute('aria-hidden');
    caption.textContent = button.getAttribute('aria-label');
    figure.removeAttribute('aria-busy');
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    if (motionAllowed())
      image.animate?.(
        [
          { opacity: 0.55, transform: 'scale(.99)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 280, easing: 'ease-out' }
      );
  }
  buttons.forEach((button) => button.addEventListener('click', () => select(button)));
}

// Toutes les données restent dans la page jusqu’à l’ouverture du logiciel de messagerie.
function initInquiry() {
  const dialog = $('#inscription'),
    form = $('form'),
    fields = form.elements;
  const draft = $('#draft'),
    message = $('#message');
  const days = [...form.querySelectorAll('[name=jour]')];
  const mailto = $('#email-contact').getAttribute('href');
  $('#recipient').textContent = mailto.slice(7);
  const now = new Date();
  fields.debut.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  document.querySelectorAll('.request').forEach((button) =>
    button.addEventListener('click', (event) => {
      event.preventDefault();
      if (!dialog.showModal) {
        window.location.href = mailto;
        return;
      }
      dialog.showModal();
      dialog.scrollTop = 0;
    })
  );
  $('#close').onclick = () => dialog.close();
  dialog.addEventListener('click', (event) => {
    const rect = dialog.getBoundingClientRect();
    if (
      event.target === dialog &&
      (event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom)
    )
      dialog.close();
  });
  function checkDays() {
    const count = days.filter((d) => d.checked).length;
    days[0].setCustomValidity(count ? '' : 'Choisissez au moins un jour.');
    fields.heures.max = (count || 5) * 10;
  }
  days.forEach((input) => (input.onchange = checkDays));
  function checkWeeks() {
    const partial = fields.annee.value === 'Année incomplète';
    $('#weeks').hidden = !partial;
    fields.semaines.disabled = !partial;
    fields.semaines.required = partial;
  }
  fields.annee.onchange = checkWeeks;
  checkWeeks();
  checkDays();
  function showDraft(show) {
    form.hidden = show;
    draft.hidden = !show;
    $('#copy').textContent = 'Copier le texte';
    dialog.scrollTop = 0;
    (show ? $('#send') : fields.parent).focus({ preventScroll: true });
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const values = Object.fromEntries(data);
    const date = values.debut.split('-').reverse().join('/');
    const schedule = values.annee + (values.semaines ? ' (' + values.semaines + ' semaines)' : '');
    const text = [
      'Bonjour Corinne et Catarina,',
      '',
      'Je souhaiterais savoir si vous avez une place à partir du ' + date + '.',
      values.enfant ? 'Prénom de l’enfant : ' + values.enfant : null,
      'Âge ou terme prévu : ' + values.age,
      'Jours souhaités : ' + data.getAll('jour').join(', '),
      'Heures par semaine : ' + values.heures.replace('.', ','),
      schedule,
      '',
      values.message.trim() || null,
      '',
      'Merci et à bientôt,',
      values.parent,
      values.tel,
      values.email,
    ]
      .filter((line) => line !== null)
      .join('\r\n');
    message.value = text;
    $('#send').href =
      mailto +
      '?subject=' +
      encodeURIComponent('Demande de place à partir du ' + date) +
      '&body=' +
      encodeURIComponent(text);
    showDraft(true);
  });
  $('#edit').onclick = () => showDraft(false);
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(message.value);
      $('#copy').textContent = 'Texte copié';
    } catch {
      message.focus();
      message.select();
      $('#copy').textContent = 'Texte sélectionné, à copier';
    }
  };

  form.querySelector('[type=submit]').disabled = false;
}
function initMotion() {
  if (!('IntersectionObserver' in window)) return;
  const visibility = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) target.classList.toggle('paused', !isIntersecting);
  });
  document.querySelectorAll('.scene, .fly, .story').forEach((el) => visibility.observe(el));
  if (motionAllowed()) {
    const appear = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ target, isIntersecting }) => {
          if (!isIntersecting) return;
          target.classList.add('arrived');
          appear.unobserve(target);
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -3% 0px' }
    );
    [
      '.numbers > div',
      '.home > div',
      '.profiles article',
      '.team h2, .day h2, .faq h2, .shared',
      '.moments article',
      '.faq details',
      '.contact .wrap > *',
    ].forEach((selector) => {
      document.querySelectorAll(selector).forEach((el, i) => {
        const stagger = el.matches('details')
          ? 45
          : el.matches('.moments article') && window.innerWidth <= 1020
            ? 0
            : 95;
        if (!el.matches('h2, .shared')) {
          el.style.setProperty('--delay', i * stagger + 'ms');
        }
        appear.observe(el);
      });
    });
  }
}
// Sans JavaScript, l’attribut name des éléments details regroupe les questions.
// Ici, la fermeture visuelle se termine avant de retirer l’attribut open.
function initQuestions() {
  const header = $('header');
  const questions = [...document.querySelectorAll('.faq details')];
  const transitions = new WeakMap();
  function setAnswer(item, opening) {
    const panel = item.querySelector('.answer');
    const animated = motionAllowed() && panel.animate;
    const height = animated && item.open ? panel.getBoundingClientRect().height : 0;
    const opacity = animated && item.open ? Number(getComputedStyle(panel).opacity) : 0;
    transitions.get(item)?.cancel();
    transitions.delete(item);
    item.classList.toggle('closing', Boolean(animated && !opening));
    panel.inert = !opening;
    item.open = animated ? true : opening;
    if (!animated) return;

    const transition = panel.animate(
      [
        { height: height + 'px', opacity, transform: 'translateY(' + -6 * (1 - opacity) + 'px)' },
        {
          height: (opening ? panel.scrollHeight : 0) + 'px',
          opacity: opening ? 1 : 0,
          transform: opening ? 'translateY(0)' : 'translateY(-6px)',
        },
      ],
      { duration: opening ? 440 : 300, easing: 'cubic-bezier(.22,.74,.28,1)', fill: 'both' }
    );
    transitions.set(item, transition);
    transition.onfinish = () => {
      if (transitions.get(item) !== transition) return;
      item.open = opening;
      item.classList.remove('closing');
      transition.cancel();
      transitions.delete(item);
    };
  }

  const expanded = (item) => item.open && !item.classList.contains('closing');
  questions.forEach((item) => {
    item.removeAttribute('name');
    const summary = item.querySelector('summary');
    summary.addEventListener('click', (event) => {
      event.preventDefault();
      const opening = !expanded(item);
      const previous = questions.find(expanded);
      if (opening && previous) setAnswer(previous, false);
      setAnswer(item, opening);

      // La question sélectionnée doit rester visible sous le menu après la fermeture.
      if (opening && previous && questions.indexOf(previous) < questions.indexOf(item)) {
        const align = () => {
          if (!expanded(item)) return;
          const top = summary.getBoundingClientRect().top;
          if (top < header.offsetHeight && top > -innerHeight) {
            summary.scrollIntoView?.({
              block: 'start',
              behavior: motionAllowed() ? 'smooth' : 'instant',
            });
          }
        };
        const closing = transitions.get(previous);
        if (closing) closing.addEventListener('finish', align, { once: true });
        else align();
      }
    });
  });
}

initNavigation();
initGallery();
initInquiry();
initQuestions();
initMotion();
