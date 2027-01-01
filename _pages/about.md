---
layout: default
title: About
permalink: /about/
description: >-
  Lam Nguyen, researcher. Semantic data infrastructure for trustworthy AI agents, with AI for science as the main application.
---

<p class="tagline">
  <span class="joiner">is a </span><span>researcher</span><span class="joiner">,</span><br />
  <span>software engineer</span><span class="joiner">, and</span><br />
  <span>problem solver</span><span class="joiner">.</span>
</p>

<section id="about" class="intro">
  <p><strong>I build semantic data infrastructure for trustworthy AI agents.</strong></p>
  <p>I am a Member of Technical Staff at the Center for Materials Data Science, working on vector search and research computing, and a Software Engineer at Microsoft, working on agentic security. I want agents to get the right context, from the right source, at a bounded cost. I apply methods from <em>databases</em> and <em>algorithms</em> to LLM reasoning: vector search, agent memory, and fast, verifiable query processing.</p>
  <p>Like the universe, my research interests are expanding:</p>
  <ul class="rows pairs">
    <li><strong>Vector search</strong><span>graph-based indexing, hardware-aware algorithms, and graph theory.</span></li>
    <li><strong>Algorithms</strong><span>batch-dynamic graphs, online refinement, tree search, and bandits.</span></li>
    <li><strong>Agentic memory</strong><span>memory tiers, eviction policies, and dreaming engines.</span></li>
    <li><strong>Semantic data</strong><span>ontology matching, dynamic knowledge bases, and governance.</span></li>
    <li><strong>AI for science</strong><span>scientific agents and hypothesis validation.</span></li>
  </ul>
</section>

<section id="work" class="named">
  <h2>Notable work</h2>
  <div>
  <ul class="rows pairs">
    {% for p in site.data.projects %}
      {% if p.notable %}
        {%- assign href = p.links[0].url -%}
        {%- unless href contains '://' -%}{%- assign href = href | relative_url -%}{%- endunless -%}
        <li>
          <a class="notable-name" href="{{ href }}">{{ p.title }}<span class="arrow" aria-hidden="true">↗</span></a>
          <span>{{ p.blurb }}{% if p.stat %}<small>{{ p.stat }}</small>{% endif %}</span>
        </li>
      {% endif %}
    {% endfor %}
  </ul>
  <p class="more"><a href="{{ '/projects/' | relative_url }}">All projects</a> · <a href="{{ '/resume/' | relative_url }}">Resume</a></p>
  </div>
</section>

<section id="background" class="intro">
  <p>Previously, I interned at Microsoft and Amazon. Before that, I trained competitive programming, with honorable mentions at the <a href="https://icpc.global/ICPCID/6R4PCMCBJSSW">ICPC East Central North America</a> regional and a place in the top 1% of <a href="https://leetcode.com/u/lamng3/">LeetCode contests</a>. I still find data structures a useful way to think about semantic data infrastructure. Growing up, I trained competitive math, earning gold at the Hanoi Open Mathematics Competition and silver at the Singapore Mathematical Olympiad.</p>
  <p>I hold a B.S. and an M.S. in Computer Science from <a href="https://case.edu">Case Western Reserve University</a>, where I was advised by <a href="https://yinghwu.github.io">Yinghui&nbsp;Wu</a> and wrote my <a href="https://etd.ohiolink.edu/acprod/odb_etd/ws/send_file/send?accession=case1751987504689716&amp;disposition=inline">thesis</a> on ontology matching with knowledge retrieval and efficient language models.</p>
  <p>Reaching me is O(log log log n), technically polylog and practically a constant. Feel free to reach out at <strong>lamng3.work [at] gmail [dot] com</strong> to talk about any of the above.</p>
</section>

<section id="experience" class="named">
  <h2>Experience</h2>
  <ul class="rows">
    <li><span><strong>Center for Materials Data Science</strong> · Member of Technical Staff</span><time>2026–Present</time></li>
    <li><span><strong>Microsoft</strong> · Software Engineer</span><time>2025–Present</time></li>
    <li><span><strong>Center for Materials Data Science</strong> · Affiliate Researcher</span><time>2025–2026</time></li>
    <li><span><strong>Microsoft</strong> · Software Engineer Intern</span><time>2024</time></li>
    <li><span><strong>Amazon</strong> · Software Engineer Intern</span><time>2023</time></li>
    <li><span><strong>Microsoft</strong> · Software Engineer Intern</span><time>2023</time></li>
    <li><span><strong>Microsoft</strong> · Software Engineer Intern</span><time>2022</time></li>
  </ul>
</section>

<section id="publications" class="named">
  <h2>Selected publications</h2>
  <div>
  <ul class="rows">
    {% for pub in site.data.publications %}
      {% if pub.selected %}
        <li>
          <div>
            <a href="{{ '/publications/' | append: pub.slug | append: '/' | relative_url }}">{{ pub.title }}</a>
            <small>{{ pub.authors }}</small>
            <small class="venue">{{ pub.venue }}</small>
            <small class="links">
              {% if pub.pdf %}{%- assign pdf_url = pub.pdf -%}{%- unless pdf_url contains '://' -%}{%- assign pdf_url = pdf_url | relative_url -%}{%- endunless -%}<a href="{{ pdf_url }}">PDF</a>{% endif %}
              {% for link in pub.links %}{% if link.label == 'Code' %}<a href="{{ link.url }}">Code</a>{% endif %}{% endfor %}
            </small>
          </div>
          <small>{{ pub.year }}</small>
        </li>
      {% endif %}
    {% endfor %}
  </ul>
  <p class="more"><a href="{{ '/publications/' | relative_url }}">All publications</a></p>
  </div>
</section>

<section id="services" class="named">
  <h2>Services</h2>
  <p>Co-reviewer, IEEE BigData 2024.</p>
</section>
