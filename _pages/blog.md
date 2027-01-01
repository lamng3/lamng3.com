---
layout: default
permalink: /blog/
title: Algorithms
description: Study notes on algorithms, data structures, and the systems built on them, and where they turn up again in agentic memory.
---

<section class="named">
  <h2>Study notes</h2>
  <div>
    <p>Notes on algorithms, data structures, and the systems built on them, and where they turn up again in agentic memory. One page per topic, written derivation-first. The code lives in the <a href="{{ '/library/' | relative_url }}">library</a>.</p>
    <button class="search-field" type="button" data-search-open aria-label="Search the algorithm notes">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
      <span class="search-field-text">Search techniques, problems, keywords…</span>
      <kbd class="search-shortcut">⌘K</kbd>
    </button>
  </div>
</section>

<section class="named">
  <h2>Recent</h2>
  <ul class="rows">
    {% assign recent = site.data.recent | sort: 'date' | reverse %}
    {% for item in recent %}
      <li>
        <a href="{{ item.url | relative_url }}">{{ item.title }}</a>
        <time datetime="{{ item.date }}">{{ item.date | date: '%b %-d' }}</time>
      </li>
    {% endfor %}
  </ul>
</section>

<section class="named">
  <h2>Topics</h2>
  <ul class="rows">
    {% for topic in site.data.topics %}
      {% assign topic_url = '/blog/' | append: topic.slug | append: '/' %}
      {% assign topic_page = site.pages | where: 'url', topic_url | first %}
      {% assign n = topic.sections | size %}
      <li>
        <a href="{{ topic_url | relative_url }}">{{ topic.title }}</a>
        <small>{% if n == 0 %}problem list{% else %}{{ n }} technique{% if n != 1 %}s{% endif %}{% endif %} · <time datetime="{{ topic_page.last_updated | date: '%Y-%m-%d' }}">{{ topic_page.last_updated | date: '%b %-d, %Y' }}</time></small>
      </li>
    {% endfor %}
  </ul>
</section>
