-- Dockup: v5.3, its logo, and a link to its documentation on the site.
begin;
update portfolio.store_apps set
  version = '5.3',
  released = '19 Dec 2026',
  size_label = '~65 MB',
  about = 'Push to GitHub, and Dockup builds your Docker Compose stack, runs it, checks that it is healthy and keeps every earlier version one click away. One image runs as the hub or as an agent on your other servers. Agents connect out to the hub, so those servers need no open ports.',
  install = 'docker pull ramizmohammad/dockup:latest',
  logo = '{"src": "/images/logos/dockup.webp", "width": 256, "height": 256, "alt": "Dockup logo"}'::jsonb,
  features = array['Deploys from a Git repository or a folder, on push, on a schedule or by hand', 'Live logs by stage, health checks and one-click rollback', 'Alerts to Telegram, Discord, Slack, email or any JSON webhook', 'Roles, single sign-on and an audit log', 'About 11 MB of memory for the hub when idle']::text[],
  links = '[{"label": "Documentation", "href": "https://www.mohammadramiz.in/shipyard/dockup/docs"}, {"label": "Docker Hub", "href": "https://hub.docker.com/r/ramizmohammad/dockup"}, {"label": "GitHub Packages", "href": "https://github.com/RamizMohammad/Dockup/pkgs/container/dockup"}, {"label": "Source on GitHub", "href": "https://github.com/RamizMohammad/Dockup"}]'::jsonb
where slug = 'dockup';
commit;
