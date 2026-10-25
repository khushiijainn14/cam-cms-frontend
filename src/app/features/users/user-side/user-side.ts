import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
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
  currentView: 'templates' | 'websites' = 'templates';
  categories: string[] = [
    'All Templates',
    'Business',
    'Portfolio',
    'Restaurant & Cafe',
    'E-commerce',
    'Blog & Magazine',
    'Landing Pages',
    'Education'
  ];
  activeCategory: string = 'All Templates';
  searchQuery: string = '';
  templates: any[] = [];
  allTemplates: any[] = [];
  userWebsites: any[] = [];
  isLoading: boolean = true;
  isLoadingWebsites: boolean = false;
  creatingTemplateId: number | null = null;

  constructor(
    private adminservice: Adminservices,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const qCat = params['category'];
      if (qCat) {
        const matched = this.categories.find(c => c.toLowerCase() === qCat.toLowerCase());
        if (matched) {
          this.activeCategory = matched;
        }
      }

      if (params['search']) {
        this.searchQuery = params['search'];
      }

      if (params['view'] === 'websites') {
        this.currentView = 'websites';
        this.loadUserWebsites();
      } else {
        this.currentView = 'templates';
        if (this.allTemplates.length === 0) {
          this.loadTemplates();
        } else {
          this.filterTemplates();
        }
      }
    });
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
            category: t.category || 'Business',
            description: t.description || ''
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

  loadUserWebsites(): void {
    this.isLoadingWebsites = true;
    this.adminservice.getUserWebsites().subscribe({
      next: (res: any) => {
        this.userWebsites = res?.websites || [];
        this.isLoadingWebsites = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error loading user websites:', err);
        this.isLoadingWebsites = false;
        this.cdr.detectChanges();
      }
    });
  }

  setActiveCategory(cat: string): void {
    this.activeCategory = cat;
    this.filterTemplates();
    this.router.navigate([], {
      queryParams: {
        category: (cat === 'All Templates' || cat === 'All') ? null : cat,
        search: this.searchQuery || null
      },
      queryParamsHandling: 'merge'
    });
  }

  onSearchChange(query: string): void {
    this.searchQuery = query;
    this.filterTemplates();
    this.router.navigate([], {
      queryParams: {
        search: query && query.trim() ? query.trim() : null
      },
      queryParamsHandling: 'merge'
    });
  }

  filterTemplates(): void {
    let result = [...this.allTemplates];

    if (this.activeCategory && this.activeCategory !== 'All Templates' && this.activeCategory !== 'All') {
      result = result.filter(t =>
        t.category && t.category.toLowerCase().trim() === this.activeCategory.toLowerCase().trim()
      );
    }

    if (this.searchQuery && this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      result = result.filter(t =>
        (t.name && t.name.toLowerCase().includes(q)) ||
        (t.category && t.category.toLowerCase().includes(q)) ||
        (t.description && t.description.toLowerCase().includes(q))
      );
    }

    this.templates = result;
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
      this.router.navigate(['/template', template.id], {
        queryParams: { fromCategory: this.activeCategory }
      });
    }
  }

  useTemplate(template: any): void {
    if (!template?.id || this.creatingTemplateId !== null) return;

    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token) {
      alert('Please log in to use this template.');
      this.router.navigate(['/login']);
      return;
    }

    this.creatingTemplateId = template.id;
    this.cdr.detectChanges();

    this.adminservice.useTemplate(template.id).subscribe({
      next: (res: any) => {
        this.creatingTemplateId = null;
        if (res && res.website && res.website.id) {
          this.router.navigate(['/builder', res.website.id]);
        }
      },
      error: (err: any) => {
        this.creatingTemplateId = null;
        console.error('Error creating website from template:', err);
        const msg = err?.error?.message || 'Failed to create website. Please sign in or try again.';
        alert(msg);
        this.cdr.detectChanges();
      }
    });
  }

  editWebsite(website: any): void {
    if (website?.id) {
      this.router.navigate(['/builder', website.id]);
    }
  }
}