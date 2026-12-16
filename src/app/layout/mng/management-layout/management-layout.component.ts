import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { UrlConstant } from '@constants/url.constant';
import { BreadcrumbService } from '@services/common/breadcrumb.service';
import { BreadcrumbComponent } from '@widget/breadcrumb/breadcrumb.component';
import { BreadCrumb, IBreadCrumbItem } from '@widget/breadcrumb/breadcrumb.model';
import { filter } from 'rxjs';
import { ManagementHeaderComponent } from '../management-header/management-header.component';

interface IBreadcrumbEntry {
  title: string;
  link: string;
}

interface IRouteBreadcrumbState {
  leaf: IBreadcrumbEntry;
  parents: IBreadCrumbItem[];
}

function resolveLink(template: string, params: Record<string, string>): string | null {
  let missing = false;
  const resolved = template.replace(/:([A-Za-z0-9_]+)/g, (_match, key: string) => {
    const val = params[key];
    if (!val) {
      missing = true;
      return '';
    }
    return val;
  });
  return missing ? null : resolved;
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
  private readonly destroyRef = inject(DestroyRef);
  private readonly breadcrumbSvc = inject(BreadcrumbService);

  private readonly routeState = signal<IRouteBreadcrumbState | null>(null);

  readonly breadcrumb = computed<BreadCrumb | null>(() => {
    const state = this.routeState();
    if (!state) {
      return null;
    }

    const { leaf, parents } = state;
    if (leaf.link === UrlConstant.ROUTE.MANAGEMENT.DASHBOARD || leaf.title === 'Tổng quan') {
      return new BreadCrumb({ heading: leaf.title, listBreadcrumb: [] });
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

    const dynamic = this.breadcrumbSvc.dynamicParents();
    const activeParents = dynamic && dynamic.length > 0 ? dynamic : parents;
    for (const parent of activeParents) {
      pushUnique(parent);
    }

    return new BreadCrumb({ heading: leaf.title, listBreadcrumb });
  });

  constructor() {
    this.updateBreadcrumb();
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => {
      this.breadcrumbSvc.clear();
      this.updateBreadcrumb();
    });
  }

  private updateBreadcrumb(): void {
    const entries: IBreadcrumbEntry[] = [];
    const params: Record<string, string> = {};
    let currentUrl = '';
    let current: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
    let leafParents: IBreadCrumbItem[] = [];

    while (current) {
      for (const [key, val] of Object.entries(current.params)) {
        if (typeof val === 'string' && val.length > 0) {
          params[key] = val;
        }
      }
      const segment = current.url.map(u => u.path).filter(Boolean).join('/');
      if (segment) {
        currentUrl = `${currentUrl}/${segment}`;
      }
      const label = current.data['breadcrumb'];
      const parents = current.data['breadcrumbParents'] as IBreadCrumbItem[] | undefined;
      if (Array.isArray(parents) && parents.length > 0) {
        leafParents = parents;
      }
      if (typeof label === 'string' && label.trim().length > 0) {
        entries.push({ title: label.trim(), link: currentUrl });
      }
      current = current.firstChild;
    }

    if (entries.length === 0) {
      this.routeState.set(null);
      return;
    }

    const leaf = entries[entries.length - 1];
    const resolvedParents: IBreadCrumbItem[] = [];
    if (leafParents.length > 0) {
      for (const parent of leafParents) {
        const resolved = resolveLink(parent.link, params);
        if (resolved !== null) {
          resolvedParents.push({ title: parent.title, link: resolved });
        }
      }
    } else {
      for (let i = 0; i < entries.length - 1; i++) {
        resolvedParents.push(entries[i]);
      }
    }

    this.routeState.set({ leaf, parents: resolvedParents });
  }
}
