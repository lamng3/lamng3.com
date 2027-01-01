---
layout: default
title: Projects
permalink: /projects/
description: Open-source projects by Lam Nguyen, from database engines and ontology tools to machine learning in the browser.
---

<section class="named">
  <h2>Open source</h2>
  <div>
  <p>I build in the open to learn a topic all the way down: a database engine to understand <em>recovery</em>, a notebook of parallel algorithms to understand <em>work and span</em>, a framework port to understand <em>training</em>.</p>
  <p>The research projects build <em>semantic data infrastructure</em> for AI agents: KROMA aligns ontologies, OntoCheck measures whether they answer the questions scientists ask, and OntoDB stores and queries them, including vector search over the terms under a class. Next, I hope to build GPU vector search that filters by an ontology's structure, keep clusters and indexes current as edits arrive in batches, and give agents persistent memory.</p>
  <p>You'll see that I particularly like databases, vector search, graph algorithms, and knowledge graphs. If something here is useful to you, I'd love to <a href="mailto:lamng3.work@gmail.com">hear about it</a>.</p>
  </div>
</section>

<section class="named">
  <h2>Table of contents</h2>
  <ol class="toc-columns">
    {% for p in site.data.projects %}
      <li><a href="#{{ p.slug }}">{{ p.title }}</a></li>
    {% endfor %}
  </ol>
</section>

<div class="kinds sortbar" role="group" aria-label="Sort projects">
  <button type="button" data-sort="featured" aria-pressed="true">featured</button>
  <button type="button" data-sort="date" aria-pressed="false">by date</button>
  <button type="button" data-sort="stars" aria-pressed="false">by stars</button>
</div>

<div class="project-list" id="project-list">
  {% for p in site.data.projects %}
    <article class="project named" id="{{ p.slug }}" data-date="{{ p.date }}" data-stars="{{ p.stars | default: 0 }}">
      <div class="project-name">
        <h3><a href="#{{ p.slug }}">{{ p.title }}</a></h3>
        <p>
          <time datetime="{{ p.date }}">{{ p.date | date: '%B %Y' }}</time>
          {% if p.repo %}{%- assign stars = p.stars | default: 0 -%}<a href="https://github.com/{{ p.repo }}" title="GitHub stars">{{ stars }} star{% if stars != 1 %}s{% endif %}</a>{% endif %}
          <span>{{ p.languages | join: ', ' }}</span>
          <span>{{ p.category }}</span>
        </p>
      </div>
      <div class="project-text">
        <p class="project-lead">{{ p.lead }}</p>
        {% for para in p.body %}
          {{ para | markdownify }}
        {% endfor %}
        {% if p.links %}
        <p class="project-links">
          <strong>Links:</strong>
          {% for link in p.links %}
            {%- assign href = link.url -%}
            {%- unless href contains '://' -%}{%- assign href = href | relative_url -%}{%- endunless -%}
            <a href="{{ href }}">{{ link.label }}</a>{% unless forloop.last %}, {% endunless %}
          {% endfor %}
        </p>
        {% endif %}
        {% if p.image and p.links %}
          <a class="project-image" href="{{ p.links[0].url | relative_url }}" tabindex="-1" aria-hidden="true">
            <img src="{{ '/assets/img/projects/' | append: p.image | relative_url }}" alt="" loading="lazy" width="960" height="600" />
          </a>
        {% endif %}
      </div>
    </article>
  {% endfor %}
</div>
