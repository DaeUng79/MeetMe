(() => {
  const mobile = window.matchMedia("(max-width: 700px)");
  const main = document.getElementById("main");
  if (!window.HTMLDialogElement) return;

  const viewer = document.getElementById("award-viewer");
  const documentLink = main.querySelector(".award-document");
  documentLink.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    viewer.querySelector("div").replaceChildren(documentLink.querySelector(".award-paper").cloneNode(true));
    viewer.showModal();
  });
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
  });

  function mountCard() {
    const card = document.getElementById("card-template").content.firstElementChild.cloneNode(true);
    const tabs = [...card.querySelectorAll('[role="tab"]')];
    const panels = tabs.map(tab => card.querySelector("#" + tab.getAttribute("aria-controls")));
    const [work, teaching, historyPanel] = panels;
    const contact = card.querySelector("dialog");
    const ask = main.querySelector(".card-actions button");
    const badge = main.querySelector(".card-profile a");
    const restores = [];

    // Keep a single copy of each article, including the video player and its links.
    function move(node, destination) {
      const marker = document.createComment("mobile-card");
      node.replaceWith(marker);
      destination.append(node);
      restores.push(() => marker.replaceWith(node));
    }

    function entry(panel, title, subtitle, ...nodes) {
      const row = document.createElement("details");
      const summary = document.createElement("summary");
      const label = document.createElement("strong");
      label.textContent = title;
      summary.append(label, subtitle);
      row.append(summary);
      for (const node of nodes) move(node, row);
      panel.append(row);
      return row;
    }

    main.querySelectorAll(".recent-project").forEach(project => {
      const title = project.querySelector("h3");
      entry(work, title.textContent, title.dataset.summary || project.querySelector(".tag").textContent, project);
    });

    main.querySelectorAll(".courses article").forEach(course => {
      const row = entry(teaching, course.querySelector("h3").textContent, course.querySelector(".tag").textContent, course);
      row.className = "card-course";
    });
    entry(teaching, "주요 교육 활동", "기관별 강의·워크숍과 기고·자문",
      main.querySelector(".teaching-proof"), main.querySelector(".teaching-contributions"));
    const needs = entry(teaching, "업무별 상담 안내", "문서 작성 · 자료 검색 · 실무 교육 · 로컬 AI",
      main.querySelector(".needs-list"));

    const certification = main.querySelector('.timeline a[href="#champion"]').closest("article");
    const award = entry(historyPanel, main.querySelector("#dalin-title").textContent,
      "2026. 12. 28. · 행정안전부장관 표창 · 경남도민일보", main.querySelector(".award-feature"));
    const milestones = [...main.querySelectorAll(".timeline article")].filter(article =>
      article !== certification && !article.querySelector('a[href="#dalin"]'));
    const champion = entry(historyPanel, certification.querySelector("h3").textContent,
      "2026. 12. 10. · 행정안전부", certification.querySelector(".certification-logos"),
      main.querySelector(".champion-content"));
    function milestone(article) {
      const year = article.querySelector("time").textContent;
      const tag = article.querySelector(".timeline-tag").textContent;
      entry(historyPanel, article.querySelector("h3").textContent, year + " · " + tag, article);
    }
    const news = entry(historyPanel, "공무원들이 만든 ‘양산판 챗GPT’", "2025. 12. 02. · KNN 인터뷰",
      main.querySelector(".news-inner"));
    main.querySelectorAll(".coverage-card").forEach(article => {
      entry(historyPanel, article.querySelector("h3").textContent, article.querySelector(".coverage-meta").textContent, article);
    });
    milestones.forEach(milestone);
    move(main.querySelector(".contact-links"), contact);

    // Removing the iframe stops playback when the interview is folded away.
    const player = news.querySelector(".news-player");
    const video = player.querySelector("iframe");
    function syncVideo() {
      if (news.open && !historyPanel.hidden) {
        if (!player.contains(video)) player.append(video);
      } else {
        video.remove();
      }
    }
    news.addEventListener("toggle", syncVideo);

    function select(panel) {
      tabs.forEach((tab, i) => {
        const active = panels[i] === panel;
        tab.setAttribute("aria-selected", active);
        tab.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      syncVideo();
    }

    function activate(index) {
      select(panels[index]);
      tabs[index].focus({ preventScroll: true });
      history.replaceState(history.state, "", "#" + panels[index].id.replace("panel-", ""));
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activate(index));
      tab.addEventListener("keydown", event => {
        const next = {
          ArrowLeft: (index + tabs.length - 1) % tabs.length,
          ArrowRight: (index + 1) % tabs.length,
          Home: 0, End: tabs.length - 1
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        activate(next);
      });
    });

    // Preserve incoming links to the original desktop sections.
    function followHash() {
      const hash = location.hash;
      if (hash === "#contact") {
        contact.showModal();
        return;
      }
      if (contact.open) contact.close();
      const row = { "#dalin": award, "#champion": champion, "#news": news, "#needs": needs }[hash];
      const panel = row?.parentElement || panels.find(item => item.id === "panel-" + hash.slice(1));
      select(panel || work);
      if (row) row.open = true;
      if (panel) {
        const target = row?.querySelector("summary") || tabs[panels.indexOf(panel)];
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "start" });
      }
    }
    function showContact() {
      contact.showModal();
    }
    function revisitBadge() {
      if (location.hash === badge.hash) followHash();
    }
    contact.addEventListener("click", event => {
      if (event.target !== contact) return;
      const box = contact.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) contact.close();
    });
    contact.addEventListener("close", () => {
      if (mobile.matches && location.hash === "#contact") {
        history.replaceState(history.state, "", location.pathname + location.search);
        ask.focus();
      }
    });

    main.append(card);
    document.body.classList.add("has-card");
    ask.addEventListener("click", showContact);
    badge.addEventListener("click", revisitBadge);
    window.addEventListener("hashchange", followHash);
    followHash();

    return () => {
      window.removeEventListener("hashchange", followHash);
      ask.removeEventListener("click", showContact);
      badge.removeEventListener("click", revisitBadge);
      if (contact.open) contact.close();
      news.removeEventListener("toggle", syncVideo);
      player.append(video);
      restores.forEach(restore => restore());
      card.remove();
      document.body.classList.remove("has-card");
    };
  }

  let unmount;
  function syncLayout() {
    if (mobile.matches) unmount = mountCard();
    else unmount?.();
  }
  mobile.addEventListener("change", syncLayout);
  syncLayout();
})();
