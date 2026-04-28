import { Directive, EventEmitter, HostListener, Output } from '@angular/core';

@Directive({
  selector: '[appInlineEdit]',
  standalone: true
})
export class InlineEditDirective {
  @Output() update = new EventEmitter<{ key: string, value: string }>();

  @HostListener('focusin', ['$event'])
  onFocus(event: any) {
    const target = event.target as HTMLElement;
    if (target.classList.contains('editable-field')) {
      // Add subtle highlight using Tailwind classes
      target.classList.add('ring-2', 'ring-blue-400/50', 'outline-none', 'rounded', 'px-1', 'transition-all');
    }
  }

  @HostListener('focusout', ['$event'])
  onBlur(event: any) {
    const target = event.target as HTMLElement;
    if (target.classList.contains('editable-field')) {
      // Remove highlight
      target.classList.remove('ring-2', 'ring-blue-400/50', 'outline-none', 'px-1');
      
      const key = target.getAttribute('data-key');
      const value = target.innerText.trim();
      
      if (key) {
        this.update.emit({ key, value });
      }
    }
  }

  @HostListener('keydown.enter', ['$event'])
  onEnter(event: any) {
    const target = event.target as HTMLElement;
    if (target.classList.contains('editable-field')) {
      // Prevent new line on enter and blur to save
      event.preventDefault();
      target.blur();
    }
  }
}
