// assets/couple-options.js
import { Component } from '@theme/component';
import { StandardEvents } from '@shopify/events';

/**
 * @typedef {object} CoupleOptionsRefs
 * @property {HTMLSelectElement[]} [fields] - The "Her colour" and "Her size" selects.
 */

/**
 * Shows the second-tee choices only while a couple variant is selected. Hidden choices are
 * disabled, so they are neither required nor submitted with single tees.
 * @extends Component<CoupleOptionsRefs>
 */
class CoupleOptions extends Component {
  /** @type {AbortController | undefined} */
  #abort;

  connectedCallback() {
    super.connectedCallback();
    this.#abort?.abort();
    this.#abort = new AbortController();
    const section = this.closest('.shopify-section, dialog');
    section?.addEventListener(StandardEvents.productSelect, this.#handleProductSelect, { signal: this.#abort.signal });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.#abort?.abort();
  }

  /** @param {Event & { promise?: Promise<any> }} event */
  #handleProductSelect = (event) => {
    if (!(event.target instanceof Element) || event.target.closest('product-card')) return;
    event.promise
      ?.then(({ detail } = {}) => {
        const id = detail?.resource?.id;
        if (id != null) this.#toggle(String(id));
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') console.warn('[couple-options] Event promise rejected:', error);
      });
  };

  /** @param {string} variantId */
  #toggle(variantId) {
    const ids = (this.dataset.coupleIds || '').split(',');
    const isCouple = ids.includes(variantId);
    this.hidden = !isCouple;
    for (const field of this.refs.fields || []) field.disabled = !isCouple;
  }
}

if (!customElements.get('couple-options-component')) {
  customElements.define('couple-options-component', CoupleOptions);
}
