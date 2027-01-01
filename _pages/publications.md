---
layout: default
title: Publications
permalink: /publications/
description: Papers, a thesis, and a book on ontologies, knowledge graphs, language models, and database systems, each with its own page and PDF.
---

<section class="named">
  <h2>Papers</h2>
  <ul class="rows">
    {% for pub in site.data.publications %}
      {% unless pub.kind == 'book' %}
        <li>
          <div>
            <a href="{{ '/publications/' | append: pub.slug | append: '/' | relative_url }}">{{ pub.title }}</a>
            <small>{{ pub.authors }}</small>
            <small class="venue">{{ pub.venue }}</small>
          </div>
          <small>{{ pub.year }}</small>
        </li>
      {% endunless %}
    {% endfor %}
  </ul>
</section>

<section class="named">
  <h2>Book</h2>
  <ul class="rows">
    {% for pub in site.data.publications %}
      {% if pub.kind == 'book' %}
        <li>
          <div>
            <a href="{{ '/publications/' | append: pub.slug | append: '/' | relative_url }}">{{ pub.title }}</a>
            <small class="venue">{{ pub.venue }}</small>
          </div>
          <small>{{ pub.year }}</small>
        </li>
      {% endif %}
    {% endfor %}
  </ul>
</section>
