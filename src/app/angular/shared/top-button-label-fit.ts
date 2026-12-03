const LABEL_SIZE = 14;
const SMALLEST_LABEL = 7;

/**
 * The top row gives each button a width. This reduces that button's label
 * until the words fit on one line inside that width.
 */
export function fitTopButtonLabels(root: ParentNode = document): void {
  root.querySelectorAll('.top-buttons-container').forEach(row => {
    fitRow(row as HTMLElement);
  });
}

function fitRow(row: HTMLElement): void {
  const buttons = Array.from(row.querySelectorAll(':scope > .button')) as HTMLButtonElement[];
  if (buttons.length === 0) {
    return;
  }

  for (const button of buttons) {
    button.style.fontSize = '';
    button.style.width = '';
    button.style.flex = '';
  }

  const widths = buttons.map(button => button.getBoundingClientRect().width);
  if (widths.every(width => width < 1)) {
    return;
  }

  buttons.forEach((button, index) => {
    button.style.flex = '0 0 auto';
    button.style.width = `${widths[index]}px`;
  });

  for (const button of buttons) {
    fitLabel(button);
  }
}

function fitLabel(button: HTMLButtonElement): void {
  button.style.fontSize = '';
  if (textFits(button)) {
    return;
  }

  const room = contentWidth(button);
  const textWidth = textWidthAtCurrentSize(button);
  if (room <= 0 || textWidth <= 0) {
    return;
  }

  let size = Math.min(LABEL_SIZE, Math.max(SMALLEST_LABEL, LABEL_SIZE * room / textWidth));
  button.style.fontSize = `${size}px`;
  while (!textFits(button) && size > SMALLEST_LABEL) {
    size = Math.max(SMALLEST_LABEL, size - 0.25);
    button.style.fontSize = `${size}px`;
  }
}

function textFits(button: HTMLButtonElement): boolean {
  return button.scrollWidth <= button.clientWidth + 1;
}

function contentWidth(button: HTMLButtonElement): number {
  const style = getComputedStyle(button);
  return button.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
}

function textWidthAtCurrentSize(button: HTMLButtonElement): number {
  const style = getComputedStyle(button);
  return button.scrollWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
}
