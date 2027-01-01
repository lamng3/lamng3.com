---
layout: default
title: Notes
permalink: /notes/
description: "Study notes from the books and courses I am working through, one page per chapter, with math."
---

<section class="named">
  <h2>Study notes</h2>
  <p>Notes from the books and courses I am working through.</p>
</section>

{%- assign books = site.notes | where: 'layout', 'notebook' | sort: 'started' | reverse %}

<section class="named">
  <h2>Books and courses</h2>
  <ul class="rows">
    {% for book in books %}
      {% include notebook-stats.liquid book=book %}
      <li>
        <div>
          <a href="{{ book.url | relative_url }}">{{ book.title }}</a>
          <small>{{ book.by }}</small>
        </div>
        <div>
          <small>{{ nb_written }} of {{ nb_total }} {{ book.unit | default: 'chapter' }}s</small>
          {% if nb_updated != '' %}<small><time datetime="{{ nb_updated }}">{{ nb_updated | date: '%b %-d, %Y' }}</time></small>{% endif %}
        </div>
      </li>
    {% endfor %}
  </ul>
</section>
