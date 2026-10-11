import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { UserSidebar } from '../sidebar/sidebar';
import { Adminservices } from '../../../core/services/adminServices/adminservices';

@Component({
  selector: 'app-user-side',
  standalone: true,
  imports: [CommonModule, UserSidebar],
  templateUrl: './user-side.html',
  styleUrl: './user-side.css'
})
export class UserSide implements OnInit {
  categories: string[] = ['All', 'Landing Page', 'Portfolio', 'Business', 'Blog'];
  activeCategory: string = 'All';
  templates: any[] = [];
  allTemplates: any[] = [];
  isLoading: boolean = true;

  constructor(
    private adminservice: Adminservices,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadTemplates();
  }

  loadTemplates(): void {
    this.isLoading = true;
    this.adminservice.getAllTemplates().subscribe({
      next: (res: any) => {
        this.allTemplates = (res || []).map((t: any) => {
          const sections = typeof t.sections === 'string' ? JSON.parse(t.sections) : t.sections;
          const previewHtml = sections ? sections.map((s: any) => this.renderHtml(s)).join('') : '';
          return {
            ...t,
            sections,
            previewHtml,
            category: t.category || 'Landing Page'
          };
        });
        this.filterTemplates();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading templates:', err);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  setActiveCategory(cat: string): void {
    this.activeCategory = cat;
    this.filterTemplates();
  }

  filterTemplates(): void {
    if (this.activeCategory === 'All') {
      this.templates = [...this.allTemplates];
    } else {
      this.templates = this.allTemplates.filter(t =>
        (t.category && t.category.toLowerCase() === this.activeCategory.toLowerCase()) ||
        (t.name && t.name.toLowerCase().includes(this.activeCategory.toLowerCase()))
      );
    }
  }

  renderHtml(section: any): string {
    if (!section || !section.section_html) return '';
    const data = { ...section.default_data, ...section.changed_data };
    return section.section_html.replace(/\{\{(.*?)\}\}/g, (match: any, key: string) => {
      const trimmedKey = key.trim();
      return data[trimmedKey] !== undefined ? data[trimmedKey] : match;
    });
  }

  previewTemplate(template: any): void {
    if (template?.id) {
      this.router.navigate(['/template', template.id]);
    }
  }

  useTemplate(template: any): void {
    if (template?.id) {
      this.router.navigate(['/builder', template.id]);
    }
  }
}