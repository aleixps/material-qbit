export type TorrentState =
  | 'error'
  | 'missingFiles'
  | 'uploading'
  | 'pausedUP'
  | 'stoppedUP'
  | 'queuedUP'
  | 'stalledUP'
  | 'checkingUP'
  | 'forcedUP'
  | 'allocating'
  | 'downloading'
  | 'metaDL'
  | 'pausedDL'
  | 'stoppedDL'
  | 'queuedDL'
  | 'stalledDL'
  | 'checkingDL'
  | 'forcedDL'
  | 'checkingResumeData'
  | 'moving'
  | 'unknown';

export interface Torrent {
  hash: string;
  name: string;
  size: number;
  total_size: number;
  progress: number;
  dlspeed: number;
  upspeed: number;
  priority: number;
  num_seeds: number;
  num_complete: number;
  num_leechs: number;
  num_incomplete: number;
  ratio: number;
  eta: number;
  state: TorrentState;
  seq_dl: boolean;
  f_l_piece_prio: boolean;
  category: string;
  tags: string; // comma-separated
  super_seeding: boolean;
  force_start: boolean;
  save_path: string;
  content_path?: string;
  added_on: number;
  completion_on: number;
  tracker: string;
  dl_limit: number;
  up_limit: number;
  downloaded: number;
  uploaded: number;
  downloaded_session: number;
  uploaded_session: number;
  amount_left: number;
  completed: number;
  max_ratio: number;
  max_seeding_time: number;
  ratio_limit: number;
  seeding_time_limit: number;
  seen_complete: number;
  auto_tmm: boolean;
  time_active: number;
  seeding_time?: number;
  availability: number;
  magnet_uri?: string;
}

export interface ServerState {
  alltime_dl: number;
  alltime_ul: number;
  average_time_queue: number;
  connection_status: 'connected' | 'firewalled' | 'disconnected';
  dht_nodes: number;
  dl_info_data: number;
  dl_info_speed: number;
  dl_rate_limit: number;
  free_space_on_disk: number;
  global_ratio: string;
  queued_io_jobs: number;
  queueing: boolean;
  read_cache_hits: string;
  read_cache_overload: string;
  refresh_interval: number;
  total_buffers_size: number;
  total_peer_connections: number;
  total_queued_size: number;
  total_wasted_session: number;
  up_info_data: number;
  up_info_speed: number;
  up_rate_limit: number;
  use_alt_speed_limits: boolean;
  write_cache_overload: string;
}

export interface Category {
  name: string;
  savePath: string;
}

export interface MainData {
  rid: number;
  full_update?: boolean;
  torrents?: Record<string, Partial<Torrent>>;
  torrents_removed?: string[];
  categories?: Record<string, Category>;
  categories_removed?: string[];
  tags?: string[];
  tags_removed?: string[];
  server_state?: Partial<ServerState>;
}

export interface TorrentProperties {
  save_path: string;
  creation_date: number;
  piece_size: number;
  comment: string;
  total_wasted: number;
  total_uploaded: number;
  total_uploaded_session: number;
  total_downloaded: number;
  total_downloaded_session: number;
  up_limit: number;
  dl_limit: number;
  time_elapsed: number;
  seeding_time: number;
  nb_connections: number;
  nb_connections_limit: number;
  share_ratio: number;
  addition_date: number;
  completion_date: number;
  created_by: string;
  dl_speed_avg: number;
  dl_speed: number;
  eta: number;
  last_seen: number;
  peers: number;
  peers_total: number;
  pieces_have: number;
  pieces_num: number;
  reannounce: number;
  seeds: number;
  seeds_total: number;
  total_size: number;
  up_speed_avg: number;
  up_speed: number;
  is_private?: boolean;
}

export type FilePriority = 0 | 1 | 6 | 7;

export interface TorrentFile {
  index: number;
  name: string;
  size: number;
  progress: number;
  priority: FilePriority;
  is_seed?: boolean;
  piece_range?: [number, number];
  availability: number;
}

export interface TorrentTracker {
  url: string;
  status: number; // 0=disabled, 1=not contacted, 2=working, 3=updating, 4=not working
  tier: number;
  num_peers: number;
  num_seeds: number;
  num_leeches: number;
  num_downloaded: number;
  msg: string;
}

export interface TorrentPeer {
  ip: string;
  port: number;
  client: string;
  connection: string;
  country: string;
  country_code: string;
  dl_speed: number;
  up_speed: number;
  downloaded: number;
  uploaded: number;
  flags: string;
  flags_desc: string;
  progress: number;
  relevance: number;
}

export interface SearchPlugin {
  enabled: boolean;
  fullName: string;
  name: string;
  supportedCategories: Array<{ id: string; name: string }>;
  url: string;
  version: string;
}

export interface SearchResult {
  descrLink: string;
  fileName: string;
  fileSize: number;
  fileUrl: string;
  nbLeechers: number;
  nbSeeders: number;
  siteUrl: string;
  engineName?: string;
  pubDate?: number;
}

export interface SearchStatus {
  id: number;
  status: 'Running' | 'Stopped';
  total: number;
}

export interface AppPreferences {
  save_path: string;
  temp_path_enabled: boolean;
  temp_path: string;
  preallocate_all: boolean;
  incomplete_files_ext: boolean;
  auto_tmm_enabled: boolean;
  start_paused_enabled?: boolean;
  add_stopped_enabled?: boolean;
  listen_port: number;
  upnp: boolean;
  max_connec: number;
  max_connec_per_torrent: number;
  max_uploads: number;
  max_uploads_per_torrent: number;
  dl_limit: number;
  up_limit: number;
  alt_dl_limit: number;
  alt_up_limit: number;
  bittorrent_protocol: number;
  limit_utp_rate: boolean;
  limit_tcp_overhead: boolean;
  dht: boolean;
  pex: boolean;
  lsd: boolean;
  encryption: number;
  anonymous_mode: boolean;
  queueing_enabled: boolean;
  max_active_downloads: number;
  max_active_uploads: number;
  max_active_torrents: number;
  max_ratio_enabled: boolean;
  max_ratio: number;
  max_seeding_time_enabled: boolean;
  max_seeding_time: number;
  web_ui_port: number;
  web_ui_username: string;
  alternative_webui_enabled: boolean;
  alternative_webui_path: string;
  bypass_local_auth: boolean;
  [key: string]: unknown;
}

export interface AddTorrentOptions {
  urls?: string;
  files?: File[];
  savepath?: string;
  category?: string;
  tags?: string;
  paused?: boolean;
  autoTMM?: boolean;
  sequentialDownload?: boolean;
  firstLastPiecePrio?: boolean;
  skip_checking?: boolean;
  dlLimit?: number;
  upLimit?: number;
}

export interface SpeedPoint {
  ts: number;
  dl: number;
  ul: number;
}

export type StatusFilter =
  | 'all'
  | 'downloading'
  | 'seeding'
  | 'completed'
  | 'stopped'
  | 'active'
  | 'inactive'
  | 'stalled'
  | 'errored';

export type ActivePage = 'torrents' | 'search' | 'categories' | 'settings';
export type ViewMode = 'table' | 'cards';
export type Density = 'compact' | 'comfortable';
export type AccentTheme = 'indigo' | 'teal' | 'emerald' | 'violet' | 'amber' | 'rose';
export type SortField =
  | 'name'
  | 'size'
  | 'progress'
  | 'dlspeed'
  | 'upspeed'
  | 'eta'
  | 'ratio'
  | 'added_on'
  | 'state'
  | 'num_seeds'
  | 'category';
export type SortDirection = 'asc' | 'desc';
