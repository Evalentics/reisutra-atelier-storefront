import { Component } from '@theme/component';

/**
 * Custom embroidery quote form.
 *
 * The markup is a native GET form that posts to wa.me with the notes field named `text`,
 * so without JavaScript the customer still reaches WhatsApp with their notes. With
 * JavaScript, submit composes one readable message from every filled field and opens
 * WhatsApp in a new tab.
 *
 * Each field wrapper carries `data-quote-field` with `data-label`, and its control has a
 * `name`. The message intro and closing come from `data-intro` and `data-closing`.
 *
 * @typedef {{ form: HTMLFormElement, status?: HTMLElement }} Refs
 * @extends {Component<Refs>}
 */
class CustomQuoteFormComponent extends Component {
  requiredRefs = ['form'];

  /**
   * Builds the WhatsApp message and opens the chat.
   * @param {SubmitEvent} event
   */
  handleSubmit(event) {
    const { form, status } = this.refs;
    if (!(form instanceof HTMLFormElement)) return;
    if (!form.reportValidity()) {
      event.preventDefault();
      return;
    }

    event.preventDefault();

    const data = new FormData(form);
    const lines = [];
    const intro = this.dataset.intro;
    if (intro) lines.push(intro, '');

    const productTitle = this.dataset.product;
    if (productTitle) lines.push(`${this.dataset.productLabel || 'Product'}: ${productTitle}`);

    for (const field of this.querySelectorAll('[data-quote-field]')) {
      if (!(field instanceof HTMLElement)) continue;
      const name = field.dataset.name;
      if (!name) continue;
      const value = String(data.get(name) ?? '').trim();
      if (value) lines.push(`${field.dataset.label}: ${value}`);
    }

    const closing = this.dataset.closing;
    if (closing) lines.push('', closing);

    // The product link on its own last line makes WhatsApp show the product preview card.
    const productUrl = this.dataset.productUrl;
    if (productUrl) lines.push('', productUrl);

    const url = new URL(form.action);
    url.search = '';
    url.searchParams.set('text', lines.join('\n'));

    // On phones WhatsApp opens its app; a new tab would stay blank behind it, so use this tab.
    if (window.matchMedia('(pointer: coarse)').matches) {
      window.location.assign(url.toString());
      return;
    }

    // The "noopener" feature makes window.open return null, so detach the opener manually
    // and keep the return value to detect blocked tabs (common in in-app browsers).
    const opened = window.open(url.toString(), '_blank');
    if (opened) {
      opened.opener = null;
    } else {
      window.location.assign(url.toString());
    }

    if (status instanceof HTMLElement) {
      status.textContent = this.dataset.sentMessage || '';
    }
  }
}

if (!customElements.get('custom-quote-form')) {
  customElements.define('custom-quote-form', CustomQuoteFormComponent);
}
