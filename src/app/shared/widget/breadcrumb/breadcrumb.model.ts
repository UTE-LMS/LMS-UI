export interface IBreadCrumbItem {
  title: string;
  link: string;
}

export class BreadCrumb {
  heading: string;
  listBreadcrumb: IBreadCrumbItem[];

  constructor(init: { heading: string; listBreadcrumb: IBreadCrumbItem[]; }) {
    this.heading = init.heading;
    this.listBreadcrumb = init.listBreadcrumb;
  }
}
