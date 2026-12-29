import type {
  AddTorrentOptions,
  AppPreferences,
  Category,
  FilePriority,
  MainData,
  SearchPlugin,
  SearchResult,
  SearchStatus,
  ServerState,
  Torrent,
  TorrentFile,
  TorrentPeer,
  TorrentProperties,
  TorrentTracker,
} from '../types/qbit';
import type { QbitApi } from './qbitClient';

const GiB = 1024 ** 3;
const MiB = 1024 ** 2;
const KiB = 1024;
const nowSec = () => Math.floor(Date.now() / 1000);

function randomHash(): string {
  const chars = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 40; i++) out += chars[Math.floor(Math.random() * 16)];
  return out;
}

export class MockQbitClient implements QbitApi {
  readonly isMock = true;

  private rid = 0;
  private torrents: Record<string, Torrent> = {};
  private filesByHash: Record<string, TorrentFile[]> = {};
  private trackersByHash: Record<string, TorrentTracker[]> = {};
  private categories: Record<string, Category> = {
    Linux: { name: 'Linux', savePath: '/data/downloads/linux' },
    Movies: { name: 'Movies', savePath: '/data/media/movies' },
    TV: { name: 'TV', savePath: '/data/media/tv' },
    Music: { name: 'Music', savePath: '/data/media/music' },
    Datasets: { name: 'Datasets', savePath: '/data/datasets' },
  };
  private tags: string[] = ['4k-hdr', 'iso', 'lossless', 'long-term-seed', 'cross-seed', 'priority'];
  private serverState: ServerState = {
    alltime_dl: 14.82 * 1024 * GiB,
    alltime_ul: 38.45 * 1024 * GiB,
    average_time_queue: 2,
    connection_status: 'connected',
    dht_nodes: 412,
    dl_info_data: 42.6 * GiB,
    dl_info_speed: 38.4 * MiB,
    dl_rate_limit: 0,
    free_space_on_disk: 4.38 * 1024 * GiB,
    global_ratio: '2.59',
    queued_io_jobs: 1,
    queueing: true,
    read_cache_hits: '94.2',
    read_cache_overload: '0',
    refresh_interval: 1500,
    total_buffers_size: 128 * MiB,
    total_peer_connections: 94,
    total_queued_size: 0,
    total_wasted_session: 18 * MiB,
    up_info_data: 118.2 * GiB,
    up_info_speed: 14.2 * MiB,
    up_rate_limit: 0,
    use_alt_speed_limits: false,
    write_cache_overload: '0',
  };

  private prefs: AppPreferences = {
    // Basic & Downloads
    save_path: '/data/downloads',
    temp_path_enabled: true,
    temp_path: '/data/incomplete',
    preallocate_all: false,
    incomplete_files_ext: true,
    auto_tmm_enabled: true,
    torrent_changed_tmm_enabled: true,
    save_path_changed_tmm_enabled: false,
    category_changed_tmm_enabled: false,
    add_stopped_enabled: false,
    content_layout: 'Original',
    torrent_stop_condition: 'None',
    auto_delete_mode: 0,
    export_dir: '',
    export_dir_fin: '',
    autorun_on_torrent_added_enabled: false,
    autorun_on_torrent_added_program: '',
    autorun_enabled: false,
    autorun_program: '',
    excluded_file_names_enabled: false,
    excluded_file_names: '*.exe\n*.lnk\n*.scr',
    mail_notification_enabled: false,
    mail_notification_sender: 'qBittorrent_notification@example.com',
    mail_notification_email: '',
    mail_notification_smtp: 'smtp.changeme.com',
    mail_notification_ssl_enabled: false,
    mail_notification_auth_enabled: false,
    mail_notification_username: '',
    mail_notification_password: '',

    // Connection & Proxy
    listen_port: 51413,
    random_port: false,
    upnp: false,
    max_connec: 500,
    max_connec_per_torrent: 100,
    max_uploads: 32,
    max_uploads_per_torrent: 8,
    bittorrent_protocol: 0,
    proxy_type: 'None',
    proxy_ip: '0.0.0.0',
    proxy_port: 8080,
    proxy_auth_enabled: false,
    proxy_username: '',
    proxy_password: '',
    proxy_hostname_lookup: false,
    proxy_bittorrent: true,
    proxy_peer_connections: false,
    proxy_rss: true,
    proxy_misc: true,
    ip_filter_enabled: false,
    ip_filter_path: '',
    ip_filter_trackers: false,
    banned_IPs: '',

    // Speed & Scheduler
    dl_limit: 0,
    up_limit: 0,
    alt_dl_limit: 10 * MiB,
    alt_up_limit: 2 * MiB,
    limit_utp_rate: true,
    limit_tcp_overhead: false,
    limit_lan_peers: true,
    scheduler_enabled: false,
    schedule_from_hour: 8,
    schedule_from_min: 0,
    schedule_to_hour: 20,
    schedule_to_min: 0,
    scheduler_days: 0,

    // BitTorrent & Queueing & Seeding
    dht: true,
    pex: true,
    lsd: true,
    encryption: 0,
    anonymous_mode: false,
    queueing_enabled: true,
    max_active_downloads: 5,
    max_active_uploads: 12,
    max_active_torrents: 18,
    max_active_checking_torrents: 1,
    dont_count_slow_torrents: false,
    slow_torrent_dl_rate_threshold: 2,
    slow_torrent_ul_rate_threshold: 2,
    slow_torrent_inactive_timer: 60,
    max_ratio_enabled: true,
    max_ratio: 3.0,
    max_ratio_act: 0,
    max_seeding_time_enabled: false,
    max_seeding_time: 10080,
    max_inactive_seeding_time_enabled: false,
    max_inactive_seeding_time: 1440,
    add_trackers_enabled: false,
    add_trackers: '',

    // WebUI & DynDNS
    web_ui_address: '*',
    web_ui_port: 8080,
    web_ui_domain_list: '*',
    web_ui_username: 'admin',
    alternative_webui_enabled: true,
    alternative_webui_path: '/home/aleixps/Proyectos/material-qbit/dist',
    bypass_local_auth: false,
    bypass_auth_subnet_whitelist_enabled: false,
    bypass_auth_subnet_whitelist: '',
    use_https: false,
    web_ui_https_cert_path: '',
    web_ui_https_key_path: '',
    web_ui_max_auth_fail_count: 5,
    web_ui_ban_duration: 3600,
    web_ui_session_timeout: 3600,
    web_ui_clickjacking_protection_enabled: true,
    web_ui_csrf_protection_enabled: true,
    web_ui_secure_cookie_enabled: true,
    web_ui_host_header_validation_enabled: true,
    web_ui_use_custom_http_headers_enabled: false,
    web_ui_custom_http_headers: '',
    web_ui_reverse_proxy_enabled: false,
    web_ui_reverse_proxies_list: '',
    dyndns_enabled: false,
    dyndns_service: 0,
    dyndns_domain: 'changeme.dyndns.org',
    dyndns_username: '',
    dyndns_password: '',

    // RSS
    rss_processing_enabled: false,
    rss_refresh_interval: 30,
    rss_fetch_delay: 2,
    rss_max_articles_per_feed: 50,
    rss_auto_downloading_enabled: false,
    rss_download_repack_proper_episodes: true,
    rss_smart_episode_filters: 's(\\d+)e(\\d+)\n(\\d+)x(\\d+)',

    // Engine & libtorrent Advanced
    current_network_interface: '',
    current_interface_address: '',
    resume_data_storage_type: 'SQLite',
    memory_working_set_limit: 512,
    save_resume_data_interval: 60,
    recheck_completed_torrents: false,
    resolve_peer_countries: true,
    reannounce_when_address_changed: true,
    async_io_threads: 10,
    hashing_threads: 2,
    file_pool_size: 500,
    checking_memory_use: 32,
    disk_cache: -1,
    disk_cache_ttl: 60,
    disk_queue_size: 16 * MiB,
    disk_io_type: 0,
    disk_io_read_mode: 1,
    disk_io_write_mode: 1,
    enable_coalesce_read_write: true,
    enable_piece_extent_affinity: false,
    enable_upload_suggestions: false,
    send_buffer_watermark: 500,
    send_buffer_low_watermark: 10,
    send_buffer_watermark_factor: 50,
    connection_speed: 30,
    socket_backlog_size: 30,
    outgoing_ports_min: 0,
    outgoing_ports_max: 0,
    upnp_lease_duration: 0,
    peer_tos: 40,
    utp_tcp_mixed_mode: 0,
    idn_support_enabled: false,
    enable_multi_connections_from_same_ip: false,
    validate_https_tracker_certificate: true,
    ssrf_mitigation: true,
    block_peers_on_privileged_ports: false,
    enable_embedded_tracker: false,
    embedded_tracker_port: 9000,
    upload_slots_behavior: 0,
    upload_choking_algorithm: 1,
    announce_to_all_trackers: false,
    announce_to_all_tiers: true,
    announce_ip: '',
    max_concurrent_http_announces: 50,
    stop_tracker_timeout: 2,
    peer_turnover: 4,
    peer_turnover_cutoff: 90,
    peer_turnover_interval: 300,
    request_queue_size: 500,
    bdecode_depth_limit: 100,
    bdecode_token_limit: 10000000,
    socket_send_buffer_size: 0,
    socket_receive_buffer_size: 0,
  };

  private plugins: SearchPlugin[] = [
    {
      enabled: true,
      fullName: 'LinuxTracker',
      name: 'linuxtracker',
      supportedCategories: [
        { id: 'all', name: 'All categories' },
        { id: 'software', name: 'Software' },
      ],
      url: 'https://linuxtracker.org',
      version: '2.4.1',
    },
    {
      enabled: true,
      fullName: 'Archive.org Public Domain',
      name: 'archiveorg',
      supportedCategories: [
        { id: 'all', name: 'All categories' },
        { id: 'movies', name: 'Movies' },
        { id: 'music', name: 'Music' },
        { id: 'books', name: 'Books' },
      ],
      url: 'https://archive.org',
      version: '1.8.0',
    },
    {
      enabled: true,
      fullName: 'Academic Torrents',
      name: 'academictorrents',
      supportedCategories: [
        { id: 'all', name: 'All categories' },
        { id: 'software', name: 'Datasets' },
      ],
      url: 'https://academictorrents.com',
      version: '1.3.2',
    },
    {
      enabled: false,
      fullName: 'LibreMedia Index',
      name: 'libremedia',
      supportedCategories: [
        { id: 'all', name: 'All categories' },
        { id: 'movies', name: 'Movies' },
        { id: 'tv', name: 'TV' },
      ],
      url: 'https://libremedia.example',
      version: '1.1.0',
    },
  ];

  private searches = new Map<number, { pattern: string; results: SearchResult[]; startedAt: number; stopped: boolean }>();
  private nextSearchId = 1;

  constructor() {
    this.seedInitialTorrents();
  }

  private seedInitialTorrents() {
    const t = nowSec();
    const initial: Array<Partial<Torrent> & { hash: string; name: string; size: number; files: TorrentFile[] }> = [
      {
        hash: 'a94a8fe5ccb19ba61c4c0873d391e987982fbbd3',
        name: 'Ubuntu 26.04 LTS Desktop (amd64) + Checksums',
        size: 5.84 * GiB,
        progress: 0.684,
        dlspeed: 24.8 * MiB,
        upspeed: 3.1 * MiB,
        state: 'downloading',
        category: 'Linux',
        tags: 'iso, priority',
        ratio: 0.34,
        num_seeds: 84,
        num_complete: 642,
        num_leechs: 19,
        num_incomplete: 95,
        tracker: 'https://torrent.ubuntu.com:6969/announce',
        save_path: '/data/downloads/linux',
        added_on: t - 1800,
        seq_dl: false,
        f_l_piece_prio: true,
        auto_tmm: true,
        files: [
          { index: 0, name: 'ubuntu-26.04-desktop-amd64/ubuntu-26.04-desktop-amd64.iso', size: 5.83 * GiB, progress: 0.684, priority: 1, availability: 1 },
          { index: 1, name: 'ubuntu-26.04-desktop-amd64/SHA256SUMS', size: 2400, progress: 1, priority: 7, availability: 1 },
          { index: 2, name: 'ubuntu-26.04-desktop-amd64/SHA256SUMS.gpg', size: 833, progress: 1, priority: 7, availability: 1 },
          { index: 3, name: 'ubuntu-26.04-desktop-amd64/README.txt', size: 14200, progress: 1, priority: 1, availability: 1 },
        ],
      },
      {
        hash: 'c72b9e41d0f3a81e52b609c4a123e4f567890abc',
        name: 'Cosmos.Laundromat.2025.2160p.UHD.BluRay.REMUX.HEVC.DTS-HD.MA.7.1',
        size: 34.2 * GiB,
        progress: 0.412,
        dlspeed: 18.6 * MiB,
        upspeed: 1.4 * MiB,
        state: 'downloading',
        category: 'Movies',
        tags: '4k-hdr',
        ratio: 0.19,
        num_seeds: 31,
        num_complete: 118,
        num_leechs: 12,
        num_incomplete: 43,
        tracker: 'https://tracker.blender-open.org/announce',
        save_path: '/data/media/movies',
        added_on: t - 5400,
        seq_dl: true,
        f_l_piece_prio: true,
        auto_tmm: true,
        files: [
          { index: 0, name: 'Cosmos.Laundromat.2160p/Cosmos.Laundromat.2160p.mkv', size: 33.4 * GiB, progress: 0.41, priority: 1, availability: 1 },
          { index: 1, name: 'Cosmos.Laundromat.2160p/Extras/Making.Of.1080p.mkv', size: 780 * MiB, progress: 0.52, priority: 1, availability: 1 },
          { index: 2, name: 'Cosmos.Laundromat.2160p/Subs/English.srt', size: 96 * KiB, progress: 1, priority: 6, availability: 1 },
          { index: 3, name: 'Cosmos.Laundromat.2160p/Subs/Spanish.srt', size: 94 * KiB, progress: 1, priority: 6, availability: 1 },
          { index: 4, name: 'Cosmos.Laundromat.2160p/Sample/sample.mkv', size: 42 * MiB, progress: 0, priority: 0, availability: 1 },
        ],
      },
      {
        hash: 'e18f7d904b2c6a15e3897f2109c3d456789ab123',
        name: 'ArchLinux-2026.12.01-x86_64.iso',
        size: 1.18 * GiB,
        progress: 1,
        dlspeed: 0,
        upspeed: 6.4 * MiB,
        state: 'uploading',
        category: 'Linux',
        tags: 'iso, long-term-seed',
        ratio: 8.42,
        num_seeds: 210,
        num_complete: 1420,
        num_leechs: 14,
        num_incomplete: 38,
        tracker: 'https://archlinux.org/releng/releases/tracker/announce',
        save_path: '/data/downloads/linux',
        added_on: t - 86400 * 14,
        completion_on: t - 86400 * 14 + 92,
        auto_tmm: true,
        files: [
          { index: 0, name: 'archlinux-2026.12.01-x86_64.iso', size: 1.18 * GiB, progress: 1, priority: 1, availability: 1 },
        ],
      },
      {
        hash: 'f29e0a117c3d5b26f4908e3210d4e567890bc234',
        name: 'Open.Planet.S01.2160p.WEB-DL.DDP5.1.Atmos.H.265-GROUP',
        size: 46.8 * GiB,
        progress: 1,
        dlspeed: 0,
        upspeed: 4.9 * MiB,
        state: 'uploading',
        category: 'TV',
        tags: '4k-hdr, cross-seed',
        ratio: 3.18,
        num_seeds: 47,
        num_complete: 204,
        num_leechs: 9,
        num_incomplete: 22,
        tracker: 'https://tracker.openmedia.net/announce',
        save_path: '/data/media/tv',
        added_on: t - 86400 * 4,
        completion_on: t - 86400 * 4 + 2100,
        auto_tmm: true,
        files: [
          { index: 0, name: 'Open.Planet.S01/Open.Planet.S01E01.2160p.mkv', size: 7.9 * GiB, progress: 1, priority: 1, availability: 1 },
          { index: 1, name: 'Open.Planet.S01/Open.Planet.S01E02.2160p.mkv', size: 7.6 * GiB, progress: 1, priority: 1, availability: 1 },
          { index: 2, name: 'Open.Planet.S01/Open.Planet.S01E03.2160p.mkv', size: 8.1 * GiB, progress: 1, priority: 1, availability: 1 },
          { index: 3, name: 'Open.Planet.S01/Open.Planet.S01E04.2160p.mkv', size: 7.4 * GiB, progress: 1, priority: 1, availability: 1 },
          { index: 4, name: 'Open.Planet.S01/Open.Planet.S01E05.2160p.mkv', size: 7.8 * GiB, progress: 1, priority: 1, availability: 1 },
          { index: 5, name: 'Open.Planet.S01/Open.Planet.S01E06.2160p.mkv', size: 8.0 * GiB, progress: 1, priority: 1, availability: 1 },
        ],
      },
      {
        hash: '11a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4',
        name: 'Wikipedia-2026-11-en-all-maxi.zim',
        size: 102.4 * GiB,
        progress: 0.873,
        dlspeed: 9.2 * MiB,
        upspeed: 2.3 * MiB,
        state: 'downloading',
        category: 'Datasets',
        tags: 'long-term-seed',
        ratio: 0.91,
        num_seeds: 26,
        num_complete: 89,
        num_leechs: 18,
        num_incomplete: 64,
        tracker: 'https://tracker.kiwix.org/announce',
        save_path: '/data/datasets',
        added_on: t - 86400 * 1.5,
        auto_tmm: true,
        files: [
          { index: 0, name: 'wikipedia_en_all_maxi_2026-11.zim', size: 102.4 * GiB, progress: 0.873, priority: 1, availability: 1 },
        ],
      },
      {
        hash: '22b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5',
        name: 'Nils Frahm — Live at Montreux (2025) [24bit-96kHz FLAC]',
        size: 2.34 * GiB,
        progress: 1,
        dlspeed: 0,
        upspeed: 1.8 * MiB,
        state: 'uploading',
        category: 'Music',
        tags: 'lossless, long-term-seed',
        ratio: 5.74,
        num_seeds: 19,
        num_complete: 74,
        num_leechs: 3,
        num_incomplete: 5,
        tracker: 'https://tracker.audiophile-archive.org/announce',
        save_path: '/data/media/music',
        added_on: t - 86400 * 21,
        completion_on: t - 86400 * 21 + 310,
        auto_tmm: true,
        files: [
          { index: 0, name: 'Nils Frahm - Live at Montreux/01 - Opening.flac', size: 310 * MiB, progress: 1, priority: 1, availability: 1 },
          { index: 1, name: 'Nils Frahm - Live at Montreux/02 - Says.flac', size: 420 * MiB, progress: 1, priority: 1, availability: 1 },
          { index: 2, name: 'Nils Frahm - Live at Montreux/03 - Hammers.flac', size: 280 * MiB, progress: 1, priority: 1, availability: 1 },
          { index: 3, name: 'Nils Frahm - Live at Montreux/04 - Toilet Brushes.flac', size: 615 * MiB, progress: 1, priority: 1, availability: 1 },
          { index: 4, name: 'Nils Frahm - Live at Montreux/05 - Finale.flac', size: 710 * MiB, progress: 1, priority: 1, availability: 1 },
          { index: 5, name: 'Nils Frahm - Live at Montreux/Artwork/cover.jpg', size: 4.8 * MiB, progress: 1, priority: 1, availability: 1 },
          { index: 6, name: 'Nils Frahm - Live at Montreux/rip.log', size: 18 * KiB, progress: 1, priority: 1, availability: 1 },
        ],
      },
      {
        hash: '33c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6',
        name: 'Fedora-Workstation-Live-x86_64-44-1.2.iso',
        size: 2.41 * GiB,
        progress: 1,
        dlspeed: 0,
        upspeed: 0,
        state: 'stalledUP',
        category: 'Linux',
        tags: 'iso',
        ratio: 4.12,
        num_seeds: 0,
        num_complete: 310,
        num_leechs: 0,
        num_incomplete: 4,
        tracker: 'https://torrent.fedoraproject.org:6969/announce',
        save_path: '/data/downloads/linux',
        added_on: t - 86400 * 9,
        completion_on: t - 86400 * 9 + 185,
        auto_tmm: true,
        files: [
          { index: 0, name: 'Fedora-Workstation-Live-x86_64-44-1.2.iso', size: 2.41 * GiB, progress: 1, priority: 1, availability: 1 },
        ],
      },
      {
        hash: '44d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f7',
        name: 'Big.Buck.Bunny.4K.60fps.HDR10.AV1-OPENSOURCE',
        size: 4.92 * GiB,
        progress: 1,
        dlspeed: 0,
        upspeed: 0,
        state: 'stoppedUP',
        category: 'Movies',
        tags: '4k-hdr',
        ratio: 2.05,
        num_seeds: 0,
        num_complete: 92,
        num_leechs: 0,
        num_incomplete: 2,
        tracker: 'https://tracker.blender-open.org/announce',
        save_path: '/data/media/movies',
        added_on: t - 86400 * 30,
        completion_on: t - 86400 * 30 + 600,
        auto_tmm: true,
        files: [
          { index: 0, name: 'Big.Buck.Bunny.4K.HDR10.AV1.mkv', size: 4.92 * GiB, progress: 1, priority: 1, availability: 1 },
        ],
      },
      {
        hash: '55e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708',
        name: 'CommonCrawl-Filtered-Code-Corpus-2026Q4.tar.zst',
        size: 68.5 * GiB,
        progress: 0.24,
        dlspeed: 0,
        upspeed: 0,
        state: 'stoppedDL',
        category: 'Datasets',
        tags: '',
        ratio: 0.08,
        num_seeds: 0,
        num_complete: 14,
        num_leechs: 0,
        num_incomplete: 6,
        tracker: 'https://academictorrents.com/announce.php',
        save_path: '/data/datasets',
        added_on: t - 86400 * 2,
        auto_tmm: true,
        files: [
          { index: 0, name: 'commoncrawl-code-2026q4/part-01.tar.zst', size: 34.2 * GiB, progress: 0.48, priority: 1, availability: 1 },
          { index: 1, name: 'commoncrawl-code-2026q4/part-02.tar.zst', size: 34.3 * GiB, progress: 0, priority: 1, availability: 1 },
        ],
      },
      {
        hash: '66f708192a3b4c5d6e7f8091a2b3c4d5e6f70819',
        name: 'Rare.Documentary.Archive.1998.DVDRip.x264',
        size: 1.48 * GiB,
        progress: 0.145,
        dlspeed: 0,
        upspeed: 0,
        state: 'stalledDL',
        category: 'Movies',
        tags: '',
        ratio: 0.02,
        num_seeds: 0,
        num_complete: 1,
        num_leechs: 2,
        num_incomplete: 5,
        tracker: 'https://tracker.archive.org/announce',
        save_path: '/data/media/movies',
        added_on: t - 86400 * 6,
        auto_tmm: true,
        files: [
          { index: 0, name: 'Rare.Documentary.1998.mkv', size: 1.48 * GiB, progress: 0.145, priority: 1, availability: 0.145 },
        ],
      },
      {
        hash: '7708192a3b4c5d6e7f8091a2b3c4d5e6f708192a',
        name: 'Debian-13.2.0-amd64-DVD-1.iso',
        size: 3.92 * GiB,
        progress: 1,
        dlspeed: 0,
        upspeed: 0,
        state: 'missingFiles',
        category: 'Linux',
        tags: 'iso',
        ratio: 1.63,
        num_seeds: 0,
        num_complete: 245,
        num_leechs: 0,
        num_incomplete: 9,
        tracker: 'https://bttracker.debian.org:6969/announce',
        save_path: '/mnt/offline-drive/linux',
        added_on: t - 86400 * 42,
        completion_on: t - 86400 * 42 + 410,
        auto_tmm: false,
        files: [
          { index: 0, name: 'debian-13.2.0-amd64-DVD-1.iso', size: 3.92 * GiB, progress: 1, priority: 1, availability: 1 },
        ],
      },
    ];

    for (const item of initial) {
      const { files, ...rest } = item;
      const progress = rest.progress ?? 0;
      const size = rest.size;
      const downloaded = Math.round(size * progress);
      const uploaded = Math.round(downloaded * (rest.ratio ?? 0));
      const dlspeed = rest.dlspeed ?? 0;
      const amountLeft = Math.max(0, size - downloaded);
      const eta = dlspeed > 0 ? Math.round(amountLeft / dlspeed) : 8640000;

      this.torrents[rest.hash] = {
        hash: rest.hash,
        name: rest.name,
        size,
        total_size: size,
        progress,
        dlspeed,
        upspeed: rest.upspeed ?? 0,
        priority: 0,
        num_seeds: rest.num_seeds ?? 0,
        num_complete: rest.num_complete ?? 0,
        num_leechs: rest.num_leechs ?? 0,
        num_incomplete: rest.num_incomplete ?? 0,
        ratio: rest.ratio ?? 0,
        eta,
        state: rest.state ?? 'downloading',
        seq_dl: rest.seq_dl ?? false,
        f_l_piece_prio: rest.f_l_piece_prio ?? false,
        category: rest.category ?? '',
        tags: rest.tags ?? '',
        super_seeding: false,
        force_start: false,
        save_path: rest.save_path ?? '/data/downloads',
        added_on: rest.added_on ?? t - 3600,
        completion_on: rest.completion_on ?? 0,
        tracker: rest.tracker ?? '',
        dl_limit: 0,
        up_limit: 0,
        downloaded,
        uploaded,
        downloaded_session: Math.round(downloaded * 0.25),
        uploaded_session: Math.round(uploaded * 0.15),
        amount_left: amountLeft,
        completed: downloaded,
        max_ratio: -1,
        max_seeding_time: -1,
        ratio_limit: -2,
        seeding_time_limit: -2,
        seen_complete: t - 120,
        auto_tmm: rest.auto_tmm ?? true,
        time_active: Math.max(60, t - (rest.added_on ?? t - 3600)),
        seeding_time: progress >= 1 ? Math.max(60, t - (rest.completion_on ?? t - 1800)) : 0,
        availability: rest.state === 'stalledDL' ? 0.145 : 3.4,
        magnet_uri: `magnet:?xt=urn:btih:${rest.hash}&dn=${encodeURIComponent(rest.name)}`,
      };

      this.filesByHash[rest.hash] = files;
      this.trackersByHash[rest.hash] = [
        {
          url: '** [DHT] **',
          status: 2,
          tier: -1,
          num_peers: Math.max(4, (rest.num_seeds ?? 0) + (rest.num_leechs ?? 0)),
          num_seeds: rest.num_seeds ?? 0,
          num_leeches: rest.num_leechs ?? 0,
          num_downloaded: 0,
          msg: 'Working',
        },
        {
          url: '** [PeX] **',
          status: 2,
          tier: -1,
          num_peers: 12,
          num_seeds: 8,
          num_leeches: 4,
          num_downloaded: 0,
          msg: 'Working',
        },
        {
          url: rest.tracker || 'https://tracker.opentrackr.org:443/announce',
          status: rest.state === 'missingFiles' ? 4 : 2,
          tier: 0,
          num_peers: (rest.num_complete ?? 10) + (rest.num_incomplete ?? 2),
          num_seeds: rest.num_complete ?? 10,
          num_leeches: rest.num_incomplete ?? 2,
          num_downloaded: 1248,
          msg: rest.state === 'missingFiles' ? 'Files missing on disk' : 'Announce OK',
        },
        {
          url: 'udp://open.stealth.si:80/announce',
          status: 2,
          tier: 1,
          num_peers: 42,
          num_seeds: 31,
          num_leeches: 11,
          num_downloaded: 530,
          msg: 'Working',
        },
      ];
    }
  }

  private tick() {
    const alt = this.serverState.use_alt_speed_limits;
    const dlScale = alt ? 0.25 : 1;
    const ulScale = alt ? 0.2 : 1;

    let totalDl = 0;
    let totalUl = 0;
    let peerConns = 0;

    for (const torrent of Object.values(this.torrents)) {
      if (torrent.state === 'downloading' || torrent.state === 'forcedDL') {
        const base = torrent.dlspeed > 0 ? torrent.dlspeed : 8 * MiB;
        const jitter = (Math.random() - 0.47) * 4.5 * MiB;
        let nextDl = Math.max(1.2 * MiB, Math.min(48 * MiB, base + jitter)) * dlScale;
        if (torrent.dl_limit > 0) nextDl = Math.min(nextDl, torrent.dl_limit);
        if (this.serverState.dl_rate_limit > 0) nextDl = Math.min(nextDl, this.serverState.dl_rate_limit);

        const nextUl = Math.max(180 * KiB, Math.min(6 * MiB, (torrent.upspeed || 1.2 * MiB) + (Math.random() - 0.5) * 900 * KiB)) * ulScale;

        torrent.dlspeed = Math.round(nextDl);
        torrent.upspeed = Math.round(nextUl);

        const deltaDl = Math.round(torrent.dlspeed * 1.5);
        const deltaUl = Math.round(torrent.upspeed * 1.5);

        torrent.downloaded = Math.min(torrent.size, torrent.downloaded + deltaDl);
        torrent.completed = torrent.downloaded;
        torrent.downloaded_session += deltaDl;
        torrent.uploaded += deltaUl;
        torrent.uploaded_session += deltaUl;
        torrent.amount_left = Math.max(0, torrent.size - torrent.downloaded);
        torrent.progress = torrent.size > 0 ? torrent.downloaded / torrent.size : 1;
        torrent.ratio = torrent.downloaded > 0 ? torrent.uploaded / torrent.downloaded : 0;
        torrent.eta = torrent.dlspeed > 0 ? Math.round(torrent.amount_left / torrent.dlspeed) : 8640000;
        torrent.time_active += 2;

        const files = this.filesByHash[torrent.hash];
        if (files) {
          for (const f of files) {
            if (f.priority > 0 && f.progress < 1) {
              f.progress = Math.min(1, torrent.progress);
            }
          }
        }

        if (torrent.progress >= 1) {
          torrent.progress = 1;
          torrent.dlspeed = 0;
          torrent.amount_left = 0;
          torrent.eta = 8640000;
          torrent.state = 'uploading';
          torrent.completion_on = nowSec();
        }
        peerConns += torrent.num_seeds + torrent.num_leechs;
      } else if (torrent.state === 'uploading' || torrent.state === 'forcedUP') {
        const base = torrent.upspeed > 0 ? torrent.upspeed : 2.4 * MiB;
        const jitter = (Math.random() - 0.49) * 1.4 * MiB;
        let nextUl = Math.max(250 * KiB, Math.min(18 * MiB, base + jitter)) * ulScale;
        if (torrent.up_limit > 0) nextUl = Math.min(nextUl, torrent.up_limit);
        if (this.serverState.up_rate_limit > 0) nextUl = Math.min(nextUl, this.serverState.up_rate_limit);

        torrent.dlspeed = 0;
        torrent.upspeed = Math.round(nextUl);
        const deltaUl = Math.round(torrent.upspeed * 1.5);
        torrent.uploaded += deltaUl;
        torrent.uploaded_session += deltaUl;
        torrent.ratio = torrent.size > 0 ? torrent.uploaded / torrent.size : torrent.ratio;
        torrent.time_active += 2;
        torrent.seeding_time = (torrent.seeding_time ?? 0) + 2;
        peerConns += torrent.num_leechs;
      } else {
        torrent.dlspeed = 0;
        torrent.upspeed = 0;
      }

      totalDl += torrent.dlspeed;
      totalUl += torrent.upspeed;
    }

    this.serverState.dl_info_speed = totalDl;
    this.serverState.up_info_speed = totalUl;
    this.serverState.dl_info_data += Math.round(totalDl * 1.5);
    this.serverState.up_info_data += Math.round(totalUl * 1.5);
    this.serverState.alltime_dl += Math.round(totalDl * 1.5);
    this.serverState.alltime_ul += Math.round(totalUl * 1.5);
    this.serverState.global_ratio = (this.serverState.alltime_ul / Math.max(1, this.serverState.alltime_dl)).toFixed(2);
    this.serverState.dht_nodes = Math.max(320, Math.min(520, this.serverState.dht_nodes + Math.round((Math.random() - 0.5) * 14)));
    this.serverState.total_peer_connections = peerConns;
  }

  async login(): Promise<boolean> {
    return true;
  }

  async logout(): Promise<void> {}

  async getVersion() {
    return { appVersion: 'v5.1.0 (Demo)', apiVersion: '2.11.4' };
  }

  async getMainData(rid: number): Promise<MainData> {
    if (rid > 0) this.tick();
    this.rid += 1;
    const clonedTorrents: Record<string, Torrent> = {};
    for (const [k, v] of Object.entries(this.torrents)) {
      clonedTorrents[k] = { ...v };
    }
    return {
      rid: this.rid,
      full_update: true,
      torrents: clonedTorrents,
      categories: structuredClone(this.categories),
      tags: [...this.tags],
      server_state: { ...this.serverState },
    };
  }

  private resolveHashes(hashes: string[]): string[] {
    if (hashes.includes('all')) return Object.keys(this.torrents);
    return hashes.filter((h) => Boolean(this.torrents[h]));
  }

  async pauseTorrents(hashes: string[]): Promise<void> {
    for (const h of this.resolveHashes(hashes)) {
      const t = this.torrents[h];
      t.state = t.progress >= 1 ? 'stoppedUP' : 'stoppedDL';
      t.dlspeed = 0;
      t.upspeed = 0;
      t.force_start = false;
    }
  }

  async resumeTorrents(hashes: string[]): Promise<void> {
    for (const h of this.resolveHashes(hashes)) {
      const t = this.torrents[h];
      t.state = t.progress >= 1 ? 'uploading' : 'downloading';
      if (t.progress < 1) t.dlspeed = 12.4 * MiB;
      else t.upspeed = 2.8 * MiB;
    }
  }

  async deleteTorrents(hashes: string[]): Promise<void> {
    for (const h of this.resolveHashes(hashes)) {
      delete this.torrents[h];
      delete this.filesByHash[h];
      delete this.trackersByHash[h];
    }
  }

  async recheckTorrents(hashes: string[]): Promise<void> {
    for (const h of this.resolveHashes(hashes)) {
      const t = this.torrents[h];
      const prev = t.state;
      t.state = t.progress >= 1 ? 'checkingUP' : 'checkingDL';
      setTimeout(() => {
        if (this.torrents[h]) {
          this.torrents[h].state = prev === 'missingFiles' ? 'stoppedUP' : prev;
        }
      }, 2200);
    }
  }

  async reannounceTorrents(): Promise<void> {}

  async setForceStart(hashes: string[], value: boolean): Promise<void> {
    for (const h of this.resolveHashes(hashes)) {
      const t = this.torrents[h];
      t.force_start = value;
      if (value) {
        t.state = t.progress >= 1 ? 'forcedUP' : 'forcedDL';
      } else {
        t.state = t.progress >= 1 ? 'uploading' : 'downloading';
      }
    }
  }

  async toggleSequentialDownload(hashes: string[]): Promise<void> {
    for (const h of this.resolveHashes(hashes)) {
      this.torrents[h].seq_dl = !this.torrents[h].seq_dl;
    }
  }

  async toggleFirstLastPiecePrio(hashes: string[]): Promise<void> {
    for (const h of this.resolveHashes(hashes)) {
      this.torrents[h].f_l_piece_prio = !this.torrents[h].f_l_piece_prio;
    }
  }

  async setAutoManagement(hashes: string[], enable: boolean): Promise<void> {
    for (const h of this.resolveHashes(hashes)) {
      this.torrents[h].auto_tmm = enable;
    }
  }

  async setTorrentCategory(hashes: string[], category: string): Promise<void> {
    for (const h of this.resolveHashes(hashes)) {
      this.torrents[h].category = category;
      if (category && this.categories[category]?.savePath && this.torrents[h].auto_tmm) {
        this.torrents[h].save_path = this.categories[category].savePath;
      }
    }
  }

  async addTorrentTags(hashes: string[], tags: string[]): Promise<void> {
    for (const tag of tags) {
      if (tag && !this.tags.includes(tag)) this.tags.push(tag);
    }
    for (const h of this.resolveHashes(hashes)) {
      const existing = new Set(
        this.torrents[h].tags
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)
      );
      tags.forEach((tg) => existing.add(tg));
      this.torrents[h].tags = Array.from(existing).join(', ');
    }
  }

  async removeTorrentTags(hashes: string[], tags: string[]): Promise<void> {
    const rm = new Set(tags);
    for (const h of this.resolveHashes(hashes)) {
      this.torrents[h].tags = this.torrents[h].tags
        .split(',')
        .map((x) => x.trim())
        .filter((x) => x && !rm.has(x))
        .join(', ');
    }
  }

  async renameTorrent(hash: string, name: string): Promise<void> {
    if (this.torrents[hash]) this.torrents[hash].name = name;
  }

  async setTorrentLocation(hashes: string[], location: string): Promise<void> {
    for (const h of this.resolveHashes(hashes)) {
      this.torrents[h].save_path = location;
    }
  }

  async setTorrentDownloadLimit(hashes: string[], limit: number): Promise<void> {
    for (const h of this.resolveHashes(hashes)) {
      this.torrents[h].dl_limit = limit;
    }
  }

  async setTorrentUploadLimit(hashes: string[], limit: number): Promise<void> {
    for (const h of this.resolveHashes(hashes)) {
      this.torrents[h].up_limit = limit;
    }
  }

  async addTorrent(options: AddTorrentOptions): Promise<void> {
    const names: string[] = [];
    if (options.urls?.trim()) {
      for (const line of options.urls.split('\n').map((l) => l.trim()).filter(Boolean)) {
        const dnMatch = line.match(/[?&]dn=([^&]+)/i);
        if (dnMatch) {
          names.push(decodeURIComponent(dnMatch[1].replace(/\+/g, ' ')));
        } else {
          names.push(line.slice(0, 64));
        }
      }
    }
    if (options.files?.length) {
      for (const f of options.files) {
        names.push(f.name.replace(/\.torrent$/i, ''));
      }
    }
    if (names.length === 0) names.push('New.Torrent.Download');

    const t = nowSec();
    for (const name of names) {
      const hash = randomHash();
      const size = Math.round((1.5 + Math.random() * 12) * GiB);
      const savePath =
        options.savepath ||
        (options.category && this.categories[options.category]?.savePath) ||
        this.prefs.save_path;

      this.torrents[hash] = {
        hash,
        name,
        size,
        total_size: size,
        progress: 0.01,
        dlspeed: options.paused ? 0 : 14.2 * MiB,
        upspeed: options.paused ? 0 : 620 * KiB,
        priority: 0,
        num_seeds: options.paused ? 0 : 28,
        num_complete: 112,
        num_leechs: options.paused ? 0 : 6,
        num_incomplete: 24,
        ratio: 0,
        eta: options.paused ? 8640000 : Math.round(size / (14.2 * MiB)),
        state: options.paused ? 'stoppedDL' : 'downloading',
        seq_dl: Boolean(options.sequentialDownload),
        f_l_piece_prio: Boolean(options.firstLastPiecePrio),
        category: options.category ?? '',
        tags: options.tags ?? '',
        super_seeding: false,
        force_start: false,
        save_path: savePath,
        added_on: t,
        completion_on: 0,
        tracker: 'https://tracker.opentrackr.org:443/announce',
        dl_limit: options.dlLimit ?? 0,
        up_limit: options.upLimit ?? 0,
        downloaded: Math.round(size * 0.01),
        uploaded: 0,
        downloaded_session: Math.round(size * 0.01),
        uploaded_session: 0,
        amount_left: Math.round(size * 0.99),
        completed: Math.round(size * 0.01),
        max_ratio: -1,
        max_seeding_time: -1,
        ratio_limit: -2,
        seeding_time_limit: -2,
        seen_complete: t,
        auto_tmm: options.autoTMM ?? true,
        time_active: 1,
        seeding_time: 0,
        availability: 2.5,
        magnet_uri: `magnet:?xt=urn:btih:${hash}&dn=${encodeURIComponent(name)}`,
      };

      this.filesByHash[hash] = [
        { index: 0, name: `${name}/${name}.mkv`, size: Math.round(size * 0.97), progress: 0.01, priority: 1, availability: 1 },
        { index: 1, name: `${name}/info.nfo`, size: Math.round(size * 0.03), progress: 0.25, priority: 1, availability: 1 },
      ];
      this.trackersByHash[hash] = [
        { url: '** [DHT] **', status: 2, tier: -1, num_peers: 18, num_seeds: 14, num_leeches: 4, num_downloaded: 0, msg: 'Working' },
        { url: 'https://tracker.opentrackr.org:443/announce', status: 2, tier: 0, num_peers: 136, num_seeds: 112, num_leeches: 24, num_downloaded: 420, msg: 'Announce OK' },
      ];
    }
  }

  async getTorrentProperties(hash: string): Promise<TorrentProperties> {
    const t = this.torrents[hash];
    const piecesNum = 2048;
    const pieceSize = Math.max(256 * KiB, Math.round((t?.size ?? GiB) / piecesNum));
    return {
      save_path: t?.save_path ?? '/data/downloads',
      creation_date: (t?.added_on ?? nowSec()) - 86400 * 3,
      piece_size: pieceSize,
      comment: 'Created for open distribution — Material qBit Demo',
      total_wasted: 4.2 * MiB,
      total_uploaded: t?.uploaded ?? 0,
      total_uploaded_session: t?.uploaded_session ?? 0,
      total_downloaded: t?.downloaded ?? 0,
      total_downloaded_session: t?.downloaded_session ?? 0,
      up_limit: t?.up_limit ?? 0,
      dl_limit: t?.dl_limit ?? 0,
      time_elapsed: t?.time_active ?? 1200,
      seeding_time: t?.seeding_time ?? 0,
      nb_connections: (t?.num_seeds ?? 0) + (t?.num_leechs ?? 0),
      nb_connections_limit: 100,
      share_ratio: t?.ratio ?? 0,
      addition_date: t?.added_on ?? nowSec(),
      completion_date: t?.completion_on ?? 0,
      created_by: 'mktorrent 1.1 / libtorrent 2.0.11',
      dl_speed_avg: Math.round((t?.dlspeed ?? 0) * 0.88),
      dl_speed: t?.dlspeed ?? 0,
      eta: t?.eta ?? 8640000,
      last_seen: nowSec() - 12,
      peers: t?.num_leechs ?? 0,
      peers_total: t?.num_incomplete ?? 0,
      pieces_have: Math.round(piecesNum * (t?.progress ?? 0)),
      pieces_num: piecesNum,
      reannounce: 1420,
      seeds: t?.num_seeds ?? 0,
      seeds_total: t?.num_complete ?? 0,
      total_size: t?.size ?? 0,
      up_speed_avg: Math.round((t?.upspeed ?? 0) * 0.92),
      up_speed: t?.upspeed ?? 0,
      is_private: false,
    };
  }

  async getTorrentFiles(hash: string): Promise<TorrentFile[]> {
    return structuredClone(this.filesByHash[hash] ?? []);
  }

  async setFilePriority(hash: string, ids: number[], priority: FilePriority): Promise<void> {
    const files = this.filesByHash[hash];
    if (!files) return;
    const set = new Set(ids);
    for (const f of files) {
      if (set.has(f.index)) f.priority = priority;
    }
  }

  async getTorrentTrackers(hash: string): Promise<TorrentTracker[]> {
    return structuredClone(this.trackersByHash[hash] ?? []);
  }

  async addTorrentTrackers(hash: string, urls: string[]): Promise<void> {
    const list = this.trackersByHash[hash] ?? [];
    for (const url of urls) {
      if (url.trim()) {
        list.push({
          url: url.trim(),
          status: 2,
          tier: list.length,
          num_peers: 15,
          num_seeds: 11,
          num_leeches: 4,
          num_downloaded: 84,
          msg: 'Announce OK',
        });
      }
    }
    this.trackersByHash[hash] = list;
  }

  async removeTorrentTrackers(hash: string, urls: string[]): Promise<void> {
    const rm = new Set(urls);
    this.trackersByHash[hash] = (this.trackersByHash[hash] ?? []).filter((t) => !rm.has(t.url));
  }

  async getTorrentPeers(hash: string): Promise<TorrentPeer[]> {
    const t = this.torrents[hash];
    if (!t || (t.dlspeed === 0 && t.upspeed === 0)) return [];
    const sampleClients = ['qBittorrent/5.1.0', 'Transmission 4.0.6', 'libtorrent/2.0.11', 'Deluge 2.1.1', 'rTorrent/0.9.8'];
    const countries = [
      { code: 'DE', name: 'Germany' },
      { code: 'NL', name: 'Netherlands' },
      { code: 'US', name: 'United States' },
      { code: 'ES', name: 'Spain' },
      { code: 'SE', name: 'Sweden' },
      { code: 'JP', name: 'Japan' },
    ];
    return Array.from({ length: 6 }, (_, i) => {
      const c = countries[i % countries.length];
      const isSeeder = t.progress < 1 && i < 4;
      return {
        ip: `${185 - i * 19}.${42 + i * 17}.${91 + i * 8}.${14 + i * 29}`,
        port: 51413 + i * 111,
        client: sampleClients[i % sampleClients.length],
        connection: i % 2 === 0 ? 'uTP' : 'BT',
        country: c.name,
        country_code: c.code,
        dl_speed: isSeeder ? Math.round((t.dlspeed / 4) * (0.6 + Math.random() * 0.8)) : 0,
        up_speed: !isSeeder ? Math.round((t.upspeed / 2) * (0.5 + Math.random() * 0.9)) : Math.round(120 * KiB),
        downloaded: Math.round(240 * MiB * (i + 1)),
        uploaded: Math.round(95 * MiB * (i + 1)),
        flags: isSeeder ? 'D H E P' : 'U X E',
        flags_desc: isSeeder ? 'Downloading, DHT, Encrypted, uTP' : 'Uploading, PeX, Encrypted',
        progress: isSeeder ? 1 : Number((0.35 + i * 0.1).toFixed(2)),
        relevance: isSeeder ? 1 : 0.4,
      };
    });
  }

  async toggleSpeedLimitsMode(): Promise<void> {
    this.serverState.use_alt_speed_limits = !this.serverState.use_alt_speed_limits;
  }

  async setGlobalDownloadLimit(limit: number): Promise<void> {
    this.serverState.dl_rate_limit = limit;
    this.prefs.dl_limit = limit;
  }

  async setGlobalUploadLimit(limit: number): Promise<void> {
    this.serverState.up_rate_limit = limit;
    this.prefs.up_limit = limit;
  }

  async createCategory(category: string, savePath: string): Promise<void> {
    this.categories[category] = { name: category, savePath };
  }

  async editCategory(category: string, savePath: string): Promise<void> {
    if (this.categories[category]) this.categories[category].savePath = savePath;
  }

  async removeCategories(categories: string[]): Promise<void> {
    for (const c of categories) {
      delete this.categories[c];
      for (const t of Object.values(this.torrents)) {
        if (t.category === c) t.category = '';
      }
    }
  }

  async createTags(tags: string[]): Promise<void> {
    for (const t of tags) {
      if (t && !this.tags.includes(t)) this.tags.push(t);
    }
  }

  async deleteTags(tags: string[]): Promise<void> {
    const rm = new Set(tags);
    this.tags = this.tags.filter((t) => !rm.has(t));
    for (const torrent of Object.values(this.torrents)) {
      torrent.tags = torrent.tags
        .split(',')
        .map((x) => x.trim())
        .filter((x) => x && !rm.has(x))
        .join(', ');
    }
  }

  async getPreferences(): Promise<AppPreferences> {
    return structuredClone(this.prefs);
  }

  async setPreferences(prefs: Partial<AppPreferences>): Promise<void> {
    this.prefs = { ...this.prefs, ...prefs };
    if (prefs.dl_limit !== undefined) this.serverState.dl_rate_limit = prefs.dl_limit;
    if (prefs.up_limit !== undefined) this.serverState.up_rate_limit = prefs.up_limit;
  }

  async getNetworkInterfaces(): Promise<Array<{ name: string; value: string }>> {
    return [
      { name: 'Any interface', value: '' },
      { name: 'wg0 (WireGuard VPN)', value: 'wg0' },
      { name: 'eth0', value: 'eth0' },
      { name: 'lo', value: 'lo' },
    ];
  }

  async getSearchPlugins(): Promise<SearchPlugin[]> {
    return structuredClone(this.plugins);
  }

  async enableSearchPlugins(names: string[], enable: boolean): Promise<void> {
    const set = new Set(names);
    for (const p of this.plugins) {
      if (set.has(p.name)) p.enabled = enable;
    }
  }

  async installSearchPlugins(sources: string[]): Promise<void> {
    for (const src of sources) {
      const clean = src.split('/').pop()?.replace(/\.py$/i, '') || `plugin_${this.plugins.length + 1}`;
      if (!this.plugins.some((p) => p.name === clean)) {
        this.plugins.push({
          enabled: true,
          fullName: clean.charAt(0).toUpperCase() + clean.slice(1),
          name: clean,
          supportedCategories: [{ id: 'all', name: 'All categories' }],
          url: src,
          version: '1.0.0',
        });
      }
    }
  }

  async uninstallSearchPlugins(names: string[]): Promise<void> {
    const rm = new Set(names);
    this.plugins = this.plugins.filter((p) => !rm.has(p.name));
  }

  async updateSearchPlugins(): Promise<void> {}

  async startSearch(pattern: string): Promise<number> {
    const id = this.nextSearchId++;
    const q = pattern.trim() || 'Linux';
    const enabledEngines = this.plugins.filter((p) => p.enabled);
    const results: SearchResult[] = [
      {
        fileName: `${q} — 2026 LTS Release (amd64) [Verified]`,
        fileSize: 4.82 * GiB,
        nbSeeders: 412,
        nbLeechers: 38,
        siteUrl: 'https://linuxtracker.org',
        engineName: enabledEngines[0]?.fullName ?? 'LinuxTracker',
        descrLink: 'https://linuxtracker.org/index.php?page=torrents',
        fileUrl: `magnet:?xt=urn:btih:${randomHash()}&dn=${encodeURIComponent(`${q} 2026 LTS Release`)}`,
        pubDate: nowSec() - 86400 * 2,
      },
      {
        fileName: `${q}.2160p.UHD.HDR10.OpenArchive.mkv`,
        fileSize: 18.4 * GiB,
        nbSeeders: 164,
        nbLeechers: 21,
        siteUrl: 'https://archive.org',
        engineName: enabledEngines[1]?.fullName ?? 'Archive.org',
        descrLink: 'https://archive.org/details/sample',
        fileUrl: `magnet:?xt=urn:btih:${randomHash()}&dn=${encodeURIComponent(`${q}.2160p.UHD.HDR10`)}`,
        pubDate: nowSec() - 86400 * 5,
      },
      {
        fileName: `${q} Complete Dataset & Documentation v3.2.tar.zst`,
        fileSize: 11.7 * GiB,
        nbSeeders: 87,
        nbLeechers: 14,
        siteUrl: 'https://academictorrents.com',
        engineName: enabledEngines[2]?.fullName ?? 'Academic Torrents',
        descrLink: 'https://academictorrents.com/details/sample',
        fileUrl: `magnet:?xt=urn:btih:${randomHash()}&dn=${encodeURIComponent(`${q} Dataset v3.2`)}`,
        pubDate: nowSec() - 86400 * 11,
      },
      {
        fileName: `${q} — Lossless Studio Edition [24bit FLAC]`,
        fileSize: 1.92 * GiB,
        nbSeeders: 53,
        nbLeechers: 5,
        siteUrl: 'https://archive.org',
        engineName: enabledEngines[1]?.fullName ?? 'Archive.org',
        descrLink: 'https://archive.org/details/audio',
        fileUrl: `magnet:?xt=urn:btih:${randomHash()}&dn=${encodeURIComponent(`${q} Lossless FLAC`)}`,
        pubDate: nowSec() - 86400 * 18,
      },
      {
        fileName: `${q}.1080p.WEB-DL.x265.10bit-COMMUNITY`,
        fileSize: 3.15 * GiB,
        nbSeeders: 229,
        nbLeechers: 19,
        siteUrl: 'https://linuxtracker.org',
        engineName: enabledEngines[0]?.fullName ?? 'LinuxTracker',
        descrLink: 'https://linuxtracker.org',
        fileUrl: `magnet:?xt=urn:btih:${randomHash()}&dn=${encodeURIComponent(`${q}.1080p.WEB-DL.x265`)}`,
        pubDate: nowSec() - 86400 * 1,
      },
    ];
    this.searches.set(id, { pattern: q, results, startedAt: Date.now(), stopped: false });
    return id;
  }

  async getSearchStatus(id: number): Promise<SearchStatus[]> {
    const job = this.searches.get(id);
    if (!job) return [{ id, status: 'Stopped', total: 0 }];
    const done = job.stopped || Date.now() - job.startedAt > 900;
    return [{ id, status: done ? 'Stopped' : 'Running', total: job.results.length }];
  }

  async getSearchResults(id: number): Promise<{ results: SearchResult[]; status: string; total: number }> {
    const job = this.searches.get(id);
    if (!job) return { results: [], status: 'Stopped', total: 0 };
    const done = job.stopped || Date.now() - job.startedAt > 900;
    return {
      results: job.results,
      status: done ? 'Stopped' : 'Running',
      total: job.results.length,
    };
  }

  async stopSearch(id: number): Promise<void> {
    const job = this.searches.get(id);
    if (job) job.stopped = true;
  }

  async deleteSearch(id: number): Promise<void> {
    this.searches.delete(id);
  }
}
