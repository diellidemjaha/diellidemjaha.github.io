'use strict';

// ==========================================
// LIGHT / DARK THEME
// ==========================================

const root = document.documentElement;
const themeButton = document.querySelector('.theme-toggle');
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

function storedTheme() {
  try {
    return localStorage.getItem('dd-theme');
  } catch {
    return null;
  }
}

function setTheme(theme, persist = false) {
  root.dataset.theme = theme;

  themeButton.setAttribute(
    'aria-label',
    'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode'
  );

  document.querySelector('meta[name="theme-color"]').content =
    theme === 'dark' ? '#141615' : '#f5f5f0';

  if (persist) {
    try {
      localStorage.setItem('dd-theme', theme);
    } catch {}
  }
}

setTheme(storedTheme() || (systemTheme.matches ? 'dark' : 'light'));

themeButton.addEventListener('click', () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
});

systemTheme.addEventListener('change', e => {
  if (!storedTheme()) {
    setTheme(e.matches ? 'dark' : 'light');
  }
});


// ==========================================
// RESPONSIVE NAVIGATION
// ==========================================

const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('.navigation');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));

  menu.setAttribute(
    'aria-label',
    open ? (menu.dataset.closeLabel || 'Close navigation') : (menu.dataset.openLabel || 'Open navigation')
  );

  nav.classList.toggle('open', open);
}

menu.addEventListener('click', () => {
  setMenu(menu.getAttribute('aria-expanded') !== 'true');
});

nav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => setMenu(false));
});

document.addEventListener('keydown', e => {
  if (
    e.key === 'Escape' &&
    menu.getAttribute('aria-expanded') === 'true'
  ) {
    setMenu(false);
    menu.focus();
  }
});

document.addEventListener('click', e => {
  if (
    menu.getAttribute('aria-expanded') === 'true' &&
    !e.target.closest('.site-header')
  ) {
    setMenu(false);
  }
});

window.matchMedia('(min-width: 1101px)')
  .addEventListener('change', e => {
    if (e.matches) {
      setMenu(false);
    }
  });


// ==========================================
// GTRANSLATE + STABLE, LOCALIZED HEADER
// ==========================================

const mobileNavigation = window.matchMedia('(max-width: 1100px)');

// Keep navigation labels human-translated and independent of the
// translation engine, which may otherwise restructure adjacent anchors.
const headerLabels = {
  en: { about: 'About', work: 'Work', services: 'Services', stack: 'Tech stack', contact: 'Contact', resume: 'View résumé', navigation: 'Main navigation', language: 'Language', open: 'Open navigation', close: 'Close navigation' },
  sq: { about: 'Rreth meje', work: 'Projektet', services: 'Shërbimet', stack: 'Teknologjitë', contact: 'Kontakti', resume: 'Shiko CV-në', navigation: 'Navigimi kryesor', language: 'Gjuha', open: 'Hap menynë', close: 'Mbyll menynë' },
  de: { about: 'Über mich', work: 'Projekte', services: 'Leistungen', stack: 'Technologien', contact: 'Kontakt', resume: 'Lebenslauf', navigation: 'Hauptnavigation', language: 'Sprache', open: 'Menü öffnen', close: 'Menü schließen' },
  fr: { about: 'À propos', work: 'Projets', services: 'Services', stack: 'Technologies', contact: 'Contact', resume: 'Voir le CV', navigation: 'Navigation principale', language: 'Langue', open: 'Ouvrir le menu', close: 'Fermer le menu' },
  it: { about: 'Chi sono', work: 'Progetti', services: 'Servizi', stack: 'Tecnologie', contact: 'Contatti', resume: 'Vedi CV', navigation: 'Navigazione principale', language: 'Lingua', open: 'Apri menu', close: 'Chiudi menu' },
  es: { about: 'Sobre mí', work: 'Proyectos', services: 'Servicios', stack: 'Tecnologías', contact: 'Contacto', resume: 'Ver CV', navigation: 'Navegación principal', language: 'Idioma', open: 'Abrir menú', close: 'Cerrar menú' }
};

function supportedLanguage(value) {
  const code = String(value || '').split('|').pop().toLowerCase();
  const shortCode = code.split('-')[0];

  return headerLabels[code] ? code : (headerLabels[shortCode] ? shortCode : 'en');
}

function readHeaderLanguage() {
  try {
    const stored = JSON.parse(localStorage.getItem('__GT_TRANSLATE_LANGS') || 'null');

    if (stored && stored.tgtLang) {
      return supportedLanguage(stored.tgtLang);
    }
  } catch {}

  return supportedLanguage(root.lang);
}

let currentHeaderLanguage = readHeaderLanguage();

function localizeHeader(language) {
  currentHeaderLanguage = supportedLanguage(language);
  const labels = headerLabels[currentHeaderLanguage];

  document.querySelectorAll('.site-header [data-nav-label]').forEach(link => {
    const label = labels[link.dataset.navLabel];

    if (label && link.textContent !== label) {
      link.textContent = label;
    }
  });

  nav.setAttribute('aria-label', labels.navigation);
  nav.querySelector('.gtranslate_wrapper')?.setAttribute('aria-label', labels.language);
  menu.dataset.openLabel = labels.open;
  menu.dataset.closeLabel = labels.close;
  menu.setAttribute('aria-label', menu.getAttribute('aria-expanded') === 'true' ? labels.close : labels.open);
}

function closeMenuAfterTranslation() {
  if (mobileNavigation.matches && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
  }
}

localizeHeader(currentHeaderLanguage);

// The actual GTranslate widget emits "change" from its .gt_selector
// with values such as "en|sq". Capture the event even if a widget
// listener stops it from bubbling. No need to replace its handler.
document.addEventListener('change', event => {
  const target = event.target;

  if (!(target instanceof HTMLSelectElement) ||
      !target.matches('.site-header .gtranslate_wrapper .gt_selector') ||
      !target.value) return;

  localizeHeader(target.value);

  // Let GTranslate process the same event before collapsing the menu.
  window.setTimeout(closeMenuAfterTranslation, 0);
}, true);

// Also synchronize if translation is restored or changed by the widget.
const languageObserver = new MutationObserver(() => {
  const language = supportedLanguage(root.lang);

  if (language !== currentHeaderLanguage) {
    localizeHeader(language);
    closeMenuAfterTranslation();
  }
});

languageObserver.observe(root, {
  attributes: true,
  attributeFilter: ['lang']
});


// ==========================================
// ACTIVE NAVIGATION LINKS
// ==========================================

const navLinks = [...nav.querySelectorAll('a')];

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    const active = entries
      .filter(entry => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

    if (active) {
      navLinks.forEach(link => {
        if (link.hash === '#' + active.target.id) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }
  }, {
    rootMargin: '-20% 0px -55% 0px'
  });

  document.querySelectorAll('main section[id]').forEach(section => {
    observer.observe(section);
  });
}


// ==========================================
// PORTFOLIO PROJECTS
// ==========================================

const projects = {
  triog: {
    type: 'B2B E-commerce Engineering',

    title: 'TRIOG L.L.C.',

    description: 'A headless B2B e-commerce platform for a Florida-based company, developed using MedusaJS 2.0 and Next.js 14. I contributed as a Digital Expert, combining software development, UI/UX design and digital product presentation.',

    contributions: [
      'Storefront development using Next.js, React and TypeScript.',
      'Integration with the MedusaJS commerce backend.',
      'Interactive LDPE and HDPE product showcases.',
      'Contact form development with Resend and Zod validation.',
      'Railway deployment configuration with PostgreSQL and Redis.',
      'Product catalogues, UI/UX design and digital branding assets.'
    ]
  },

  dtmining: {
    type: 'Web development & branding',

    title: 'DTMining',

    description: 'Development and ongoing digital presence for an industrial client, bringing web functionality and brand communication together.',

    contributions: [
      'Company website and responsive content presentation.',
      'Image galleries, video archive and contact functionality.',
      'Logo and visual identity development.',
      'Consistent social media content, digital marketing and brand communication.'
    ]
  }
};


// ==========================================
// PROJECT DETAILS MODAL
// ==========================================

const dialog = document.getElementById('project-dialog');
let lastProjectButton = null;

document.querySelectorAll('.project-detail').forEach(button => {
  button.addEventListener('click', () => {
    const project = projects[button.dataset.project];

    if (!project) return;

    lastProjectButton = button;

    document.getElementById('dialog-type').textContent = project.type;
    document.getElementById('dialog-title').textContent = project.title;
    document.getElementById('dialog-description').textContent =
      project.description;

    const items = document.getElementById('dialog-contributions');

    items.replaceChildren(
      ...project.contributions.map(contribution => {
        const li = document.createElement('li');

        li.textContent = contribution;

        return li;
      })
    );

    dialog.showModal();
  });
});

dialog.querySelectorAll('.dialog-close, .dialog-dismiss')
  .forEach(button => {
    button.addEventListener('click', () => dialog.close());
  });

dialog.addEventListener('click', e => {
  if (e.target === dialog) {
    dialog.close();
  }
});

dialog.addEventListener('close', () => {
  lastProjectButton?.focus();
});


// ==========================================
// COPY EMAIL ADDRESS
// ==========================================

const copyButton = document.querySelector('.copy-button');
const copyStatus = document.querySelector('#copy-status');

let copyTimeout;

copyButton.addEventListener('click', async () => {
  const email = copyButton.dataset.copy;

  try {
    if (!navigator.clipboard) {
      throw new Error('Clipboard unavailable');
    }

    await navigator.clipboard.writeText(email);

    copyStatus.textContent = 'Email copied.';

  } catch {
    const area = document.createElement('textarea');

    area.value = email;
    area.style.position = 'fixed';
    area.style.opacity = '0';

    document.body.append(area);

    area.select();

    try {
      copyStatus.textContent = document.execCommand('copy')
        ? 'Email copied.'
        : 'Select the email above to copy it.';

    } catch {
      copyStatus.textContent = 'Select the email above to copy it.';
    }

    area.remove();
    copyButton.focus();
  }

  clearTimeout(copyTimeout);

  copyTimeout = setTimeout(() => {
    copyStatus.textContent = '';
  }, 3500);
});


// ==========================================
// DYNAMIC COPYRIGHT YEAR
// ==========================================

document.getElementById('year').textContent =
  new Date().getFullYear();
