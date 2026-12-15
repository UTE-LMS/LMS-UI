import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { UrlConstant } from '@constants/url.constant';
import { BreadcrumbComponent } from '@widget/breadcrumb/breadcrumb.component';
import { BreadCrumb, IBreadCrumbItem } from '@widget/breadcrumb/breadcrumb.model';
import { filter } from 'rxjs';
import { ManagementHeaderComponent } from '../management-header/management-header.component';

interface IBreadcrumbEntry {
  title: string;
  link: string;
}

@Component({
  selector: 'app-management-layout',
  templateUrl: './management-layout.component.html',
  styleUrl: './management-layout.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    ManagementHeaderComponent,
    BreadcrumbComponent,
  ],
})
export class ManagementLayoutComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly breadcrumb = signal<BreadCrumb | null>(null);

  constructor() {
    this.updateBreadcrumb();
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => {
      this.updateBreadcrumb();
    });
  }

  private updateBreadcrumb(): void {
    const entries: IBreadcrumbEntry[] = [];
    let currentUrl = '';
    let current: ActivatedRoute | null = this.route.root;
    let leafParents: IBreadCrumbItem[] = [];

    while (current) {
      const segment = current.snapshot.url.map(u => u.path).filter(Boolean).join('/');
      if (segment) {
        currentUrl = `${currentUrl}/${segment}`;
      }
      const label = current.snapshot.data['breadcrumb'];
      const parents = current.snapshot.data['breadcrumbParents'] as IBreadCrumbItem[] | undefined;
      if (Array.isArray(parents) && parents.length > 0) {
        leafParents = parents;
      }
      if (typeof label === 'string' && label.trim().length > 0) {
        entries.push({ title: label.trim(), link: currentUrl });
      }
      current = current.firstChild;
    }

    if (entries.length === 0) {
      this.breadcrumb.set(null);
      return;
    }

    const leaf = entries[entries.length - 1];
    if (leaf.link === UrlConstant.ROUTE.MANAGEMENT.DASHBOARD || leaf.title === 'Tổng quan') {
      this.breadcrumb.set(new BreadCrumb({ heading: leaf.title, listBreadcrumb: [] }));
      return;
    }

    const listBreadcrumb: IBreadCrumbItem[] = [
      { title: 'Tổng quan', link: UrlConstant.ROUTE.MANAGEMENT.DASHBOARD },
    ];

    const pushUnique = (item: IBreadCrumbItem): void => {
      if (
        item.link === leaf.link
        || item.title === leaf.title
        || listBreadcrumb.some(existing => existing.link === item.link || existing.title === item.title)
      ) {
        return;
      }
      listBreadcrumb.push(item);
    };

    if (leafParents.length > 0) {
      for (const parent of leafParents) {
        pushUnique(parent);
      }
    } else {
      for (let i = 0; i < entries.length - 1; i++) {
        pushUnique(entries[i]);
      }
    }

    this.breadcrumb.set(new BreadCrumb({ heading: leaf.title, listBreadcrumb }));
  }
}
