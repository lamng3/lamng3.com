---
layout: default
title: Notes
permalink: /notes/
description: "Study notes from the books and courses I am working through, one page per chapter, with math."
---

<section class="library-intro">
  <h2>Study notes</h2>
  <p>Notes from the books and courses I am working through, one page per chapter, written as I read.</p>
</section>

{%- assign books = site.notes | where: 'layout', 'notebook' | sort: 'started' | reverse %}

<ul class="library-grid notes-grid">
  {% for book in books %}
    {% include notebook-stats.liquid book=book %}
    <li class="tpl-card">
      <a href="{{ book.url | relative_url }}">
        <span class="tpl-cat">
          {{- nb_written }} of {{ nb_total }} {{ book.unit | default: 'chapter' }}s
          {%- if nb_updated != '' %} · <time datetime="{{ nb_updated }}">{{ nb_updated | date: '%b %-d, %Y' }}</time>{% endif -%}
        </span>
        <span class="tpl-title">{{ book.title }}</span>
        <span class="tpl-by">{{ book.by }}</span>
        <span class="tpl-view">Read</span>
      </a>
    </li>
  {% endfor %}
</ul>
