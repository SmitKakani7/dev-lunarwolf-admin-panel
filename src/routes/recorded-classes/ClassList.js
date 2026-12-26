"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FolderOpen, Plus, Search, Video } from "lucide-react";
import { getCategories, getClasses } from "@/api/recordedClasses";
import PagePagination from "@/components/pagePagination";
import { useLoad } from "@/hooks/useLoad";
import { DataTable, Filters, PageHeading } from "@/routes/lunar-arena/components";
import { Badge, LoadError, Loading } from "./ui";
import { STATUSES, classesPath, formatPrice } from "./model";
import arena from "@/routes/lunar-arena/arena.module.scss";
import styles from "./recordedClasses.module.scss";

const TABS = [{ value: "", label: "All" }, ...Object.entries(STATUSES).map(([value, { label, tone }]) => ({ value, label, dot: tone }))];
const START = { status: "", search: "", category_id: "", is_free: "", sort: "newest", page: 1, limit: 20 };

export default function ClassList() {
  const [filters, setFilters] = useState(START);
  const [query, setQuery] = useState("");
  const { data, error, isLoading, reload } = useLoad(JSON.stringify(filters), () => getClasses(filters));
  const { data: categories } = useLoad("categories", getCategories);

  const change = (name, value) => setFilters(current => ({ ...current, page: 1, [name]: value }));

  useEffect(() => {
    const search = query.trim();
    const timer = setTimeout(() => {
      setFilters(current => (current.search === search ? current : { ...current, search, page: 1 }));
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  const names = Object.fromEntries((categories || []).map(category => [category.id, category.name]));
  const isFiltered = Boolean(filters.status || filters.search || filters.category_id || filters.is_free);
  const columns = [
    { key: "title", label: "Title", render: item => <Link className={arena.rowTitleLink} href={classesPath + "/" + item.id}>{item.title}</Link> },
    { key: "status", label: "Status", nowrap: true, render: item => <Badge item={STATUSES[item.status]} /> },
    { key: "category", label: "Category", render: item => item.category?.name || item.category_name || names[item.category_id] || "—" },
    { key: "instructor_name", label: "Instructor" },
    { key: "price", label: "Price", align: "right", nowrap: true, render: formatPrice }
  ];

  return (
    <>
      <PageHeading
        icon={Video}
        title="Recorded classes"
        subtitle="Build a class as a draft, add lessons, then publish it."
        actions={(
          <>
            <Link className={arena.secondary} href={classesPath + "/categories"}><FolderOpen size={16} aria-hidden="true" /> Categories</Link>
            <Link className={arena.primary} href={classesPath + "/new"}><Plus size={17} aria-hidden="true" /> Create class</Link>
          </>
        )}
      />
      <section className={arena.tablePanel} aria-label="Class list">
        <div className={arena.toolbar}>
          <Filters label="Class status" items={TABS} value={filters.status} onChange={value => change("status", value)} />
          <div className={styles.filters}>
            <div className={arena.toolbarSearch}>
              <Search size={15} aria-hidden="true" />
              <input type="search" placeholder="Search classes…" aria-label="Search classes" value={query} onChange={event => setQuery(event.target.value)} />
            </div>
            <select aria-label="Category" value={filters.category_id} onChange={event => change("category_id", event.target.value)}>
              <option value="">All categories</option>
              {(categories || []).map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <select aria-label="Price" value={filters.is_free} onChange={event => change("is_free", event.target.value)}>
              <option value="">Free and paid</option>
              <option value="true">Free</option>
              <option value="false">Paid</option>
            </select>
            <select aria-label="Order" value={filters.sort} onChange={event => change("sort", event.target.value)}>
              <option value="newest">Newest</option>
              <option value="most_enrolled">Most enrolled</option>
              <option value="price_low">Lowest price</option>
              <option value="price_high">Highest price</option>
            </select>
          </div>
        </div>
        {isLoading && <Loading label="Loading classes" />}
        {error && !data && <LoadError error={error} onRetry={reload} />}
        {data && (
          <DataTable
            columns={columns}
            rows={data.items}
            label="Classes"
            empty={isFiltered ? "No classes match these filters." : "No classes yet."}
          />
        )}
      </section>
      {data && data.total > 0 && (
        <PagePagination
          currentPage={filters.page}
          totalPages={data.pages}
          itemsPerPage={filters.limit}
          totalItems={data.total}
          onPageChange={page => setFilters(current => ({ ...current, page }))}
        />
      )}
    </>
  );
}
