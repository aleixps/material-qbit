import React, { useMemo, useState } from 'react';
import {
  Cpu,
  Gauge,
  Globe,
  HardDrive,
  Network,
  Rss,
  Search,
  Shield,
  Sliders,
  X,
} from 'lucide-react';
import type { AppPreferences } from '../types/qbit';
import { M3Switch } from './ui/M3';

const KiB = 1024;

type FieldKind =
  | 'boolean'
  | 'text'
  | 'password'
  | 'number'
  | 'float'
  | 'kib'
  | 'textarea'
  | 'select';

interface SelectOption {
  value: string | number;
  label: string;
}

interface SettingFieldDef {
  key: string;
  label: string;
  desc?: string;
  kind: FieldKind;
  options?: SelectOption[];
  placeholder?: string;
  unit?: string;
  step?: number;
  min?: number;
  showWhen?: (draft: AppPreferences) => boolean;
}

interface SettingSectionDef {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  fields: SettingFieldDef[];
}

function buildAllSections(
  netInterfaces: Array<{ name: string; value: string }>
): SettingSectionDef[] {
  const ifaceOptions: SelectOption[] =
    netInterfaces.length > 0
      ? netInterfaces.map((n) => ({ value: n.value, label: n.name || n.value || 'Any interface' }))
      : [{ value: '', label: 'Any interface' }];

  return [
    {
      id: 'downloads',
      title: 'Downloads, Storage & Automation',
      subtitle: 'Paths, Auto TMM, content layout, exclusions, external scripts, and SMTP notifications',
      icon: <HardDrive className="w-4 h-4" />,
      fields: [
        {
          key: 'save_path',
          label: 'Default Save Path',
          desc: 'Where finished torrents are stored',
          kind: 'text',
          placeholder: '/downloads',
        },
        {
          key: 'temp_path_enabled',
          label: 'Keep Incomplete Torrents in Separate Folder',
          desc: 'Move files to save path only after completion',
          kind: 'boolean',
        },
        {
          key: 'temp_path',
          label: 'Incomplete Torrents Path',
          desc: 'Temporary staging folder',
          kind: 'text',
          showWhen: (d) => Boolean(d.temp_path_enabled),
        },
        {
          key: 'auto_tmm_enabled',
          label: 'Automatic Torrent Management by Default',
          desc: 'Route new torrents into category folders automatically',
          kind: 'boolean',
        },
        {
          key: 'use_subcategories',
          label: 'Enable Subcategories',
          desc: 'Allow nested category hierarchies (e.g. Media/Movies)',
          kind: 'boolean',
        },
        {
          key: 'use_category_paths_in_manual_mode',
          label: 'Use Category Paths in Manual Mode',
          kind: 'boolean',
        },
        {
          key: 'torrent_changed_tmm_enabled',
          label: 'Relocate Torrent When Category Changes',
          desc: 'Auto TMM action when assigning a different category',
          kind: 'boolean',
        },
        {
          key: 'save_path_changed_tmm_enabled',
          label: 'Relocate Affected Torrents When Default Save Path Changes',
          kind: 'boolean',
        },
        {
          key: 'category_changed_tmm_enabled',
          label: 'Relocate Affected Torrents When Category Save Path Changes',
          kind: 'boolean',
        },
        {
          key: 'incomplete_files_ext',
          label: 'Append .!qB Extension to Incomplete Files',
          desc: 'Helps media servers ignore partially downloaded files',
          kind: 'boolean',
        },
        {
          key: 'preallocate_all',
          label: 'Pre-allocate Disk Space for All Files',
          desc: 'Reduces fragmentation on spinning disks',
          kind: 'boolean',
        },
        {
          key: 'content_layout',
          label: 'Torrent Content Layout',
          desc: 'How folders are created for new torrents',
          kind: 'select',
          options: [
            { value: 'Original', label: 'Original' },
            { value: 'Subfolder', label: 'Create subfolder' },
            { value: 'NoSubfolder', label: "Don't create subfolder" },
          ],
        },
        {
          key: 'add_stopped_enabled',
          label: 'Do Not Start Downloads Automatically (v5+)',
          desc: 'Add new torrents in stopped state',
          kind: 'boolean',
          showWhen: (d) => 'add_stopped_enabled' in d || !('start_paused_enabled' in d),
        },
        {
          key: 'start_paused_enabled',
          label: 'Do Not Start Downloads Automatically (v4.x)',
          desc: 'Add new torrents in paused state',
          kind: 'boolean',
          showWhen: (d) => 'start_paused_enabled' in d,
        },
        {
          key: 'add_to_top_of_queue',
          label: 'Add New Torrents to Top of Queue',
          kind: 'boolean',
        },
        {
          key: 'torrent_stop_condition',
          label: 'Torrent Stop Condition',
          desc: 'Automatically stop torrent once condition is met',
          kind: 'select',
          options: [
            { value: 'None', label: 'None' },
            { value: 'MetadataReceived', label: 'Metadata received' },
            { value: 'FilesChecked', label: 'Files checked' },
          ],
        },
        {
          key: 'auto_delete_mode',
          label: 'Delete .torrent Files Afterwards',
          kind: 'select',
          options: [
            { value: 0, label: 'Never' },
            { value: 1, label: 'If added' },
            { value: 2, label: 'Always' },
          ],
        },
        {
          key: 'export_dir',
          label: 'Copy .torrent Files To',
          desc: 'Archive added .torrent files to a directory',
          kind: 'text',
          placeholder: '/path/to/torrents',
        },
        {
          key: 'export_dir_fin',
          label: 'Copy .torrent Files for Finished Downloads To',
          kind: 'text',
          placeholder: '/path/to/finished-torrents',
        },
        {
          key: 'excluded_file_names_enabled',
          label: 'Exclude File Names',
          desc: 'Skip matching files automatically when adding torrents',
          kind: 'boolean',
        },
        {
          key: 'excluded_file_names',
          label: 'Excluded File Name Patterns (one per line)',
          kind: 'textarea',
          placeholder: '*.exe\n*.lnk',
          showWhen: (d) => Boolean(d.excluded_file_names_enabled),
        },
        {
          key: 'autorun_on_torrent_added_enabled',
          label: 'Run External Program on Torrent Added',
          kind: 'boolean',
        },
        {
          key: 'autorun_on_torrent_added_program',
          label: 'Command on Torrent Added',
          desc: 'Supports %N (name), %L (category), %F (content path), %R (root path), %D (save path), %I (hash)',
          kind: 'text',
          showWhen: (d) => Boolean(d.autorun_on_torrent_added_enabled),
        },
        {
          key: 'autorun_enabled',
          label: 'Run External Program on Torrent Finished',
          kind: 'boolean',
        },
        {
          key: 'autorun_program',
          label: 'Command on Torrent Finished',
          desc: 'Supports %N, %L, %G (tags), %F, %R, %D, %C (files), %Z (size), %T (tracker), %I (hash)',
          kind: 'text',
          showWhen: (d) => Boolean(d.autorun_enabled),
        },
        {
          key: 'mail_notification_enabled',
          label: 'Email Notification Upon Download Completion',
          kind: 'boolean',
        },
        {
          key: 'mail_notification_sender',
          label: 'Email Sender (From)',
          kind: 'text',
          showWhen: (d) => Boolean(d.mail_notification_enabled),
        },
        {
          key: 'mail_notification_email',
          label: 'Email Recipient (To)',
          kind: 'text',
          showWhen: (d) => Boolean(d.mail_notification_enabled),
        },
        {
          key: 'mail_notification_smtp',
          label: 'SMTP Server',
          kind: 'text',
          showWhen: (d) => Boolean(d.mail_notification_enabled),
        },
        {
          key: 'mail_notification_ssl_enabled',
          label: 'SMTP Uses SSL/TLS Connection',
          kind: 'boolean',
          showWhen: (d) => Boolean(d.mail_notification_enabled),
        },
        {
          key: 'mail_notification_auth_enabled',
          label: 'SMTP Authentication Required',
          kind: 'boolean',
          showWhen: (d) => Boolean(d.mail_notification_enabled),
        },
        {
          key: 'mail_notification_username',
          label: 'SMTP Username',
          kind: 'text',
          showWhen: (d) =>
            Boolean(d.mail_notification_enabled) && Boolean(d.mail_notification_auth_enabled),
        },
        {
          key: 'mail_notification_password',
          label: 'SMTP Password',
          kind: 'password',
          placeholder: 'Leave blank to keep current',
          showWhen: (d) =>
            Boolean(d.mail_notification_enabled) && Boolean(d.mail_notification_auth_enabled),
        },
      ],
    },
    {
      id: 'speed',
      title: 'Speed Limits & Scheduler',
      subtitle: 'Global & alternative rate limits, protocol rate rules, and schedule windows',
      icon: <Gauge className="w-4 h-4" />,
      fields: [
        {
          key: 'dl_limit',
          label: 'Global Download Rate Limit (0 = ∞)',
          unit: 'KiB/s',
          kind: 'kib',
          min: 0,
        },
        {
          key: 'up_limit',
          label: 'Global Upload Rate Limit (0 = ∞)',
          unit: 'KiB/s',
          kind: 'kib',
          min: 0,
        },
        {
          key: 'alt_dl_limit',
          label: 'Alternative (Turtle) Download Rate Limit',
          unit: 'KiB/s',
          kind: 'kib',
          min: 0,
        },
        {
          key: 'alt_up_limit',
          label: 'Alternative (Turtle) Upload Rate Limit',
          unit: 'KiB/s',
          kind: 'kib',
          min: 0,
        },
        {
          key: 'limit_utp_rate',
          label: 'Apply Rate Limit to µTP Protocol',
          desc: 'Enforce global rate limits over UDP/µTP peers',
          kind: 'boolean',
        },
        {
          key: 'limit_tcp_overhead',
          label: 'Apply Rate Limit to Transport Overhead',
          desc: 'Include TCP/IP protocol overhead in rate calculations',
          kind: 'boolean',
        },
        {
          key: 'limit_lan_peers',
          label: 'Apply Rate Limit to Peers on LAN',
          desc: 'Disable to allow full gigabit speeds on local network peers',
          kind: 'boolean',
        },
        {
          key: 'scheduler_enabled',
          label: 'Schedule Use of Alternative Rate Limits',
          desc: 'Automatically activate Turtle mode on a recurring schedule',
          kind: 'boolean',
        },
        {
          key: 'schedule_from_hour',
          label: 'Schedule Start Hour (0–23)',
          kind: 'number',
          min: 0,
          showWhen: (d) => Boolean(d.scheduler_enabled),
        },
        {
          key: 'schedule_from_min',
          label: 'Schedule Start Minute (0–59)',
          kind: 'number',
          min: 0,
          showWhen: (d) => Boolean(d.scheduler_enabled),
        },
        {
          key: 'schedule_to_hour',
          label: 'Schedule End Hour (0–23)',
          kind: 'number',
          min: 0,
          showWhen: (d) => Boolean(d.scheduler_enabled),
        },
        {
          key: 'schedule_to_min',
          label: 'Schedule End Minute (0–59)',
          kind: 'number',
          min: 0,
          showWhen: (d) => Boolean(d.scheduler_enabled),
        },
        {
          key: 'scheduler_days',
          label: 'Schedule Days',
          kind: 'select',
          showWhen: (d) => Boolean(d.scheduler_enabled),
          options: [
            { value: 0, label: 'Every day' },
            { value: 1, label: 'Every weekday' },
            { value: 2, label: 'Every weekend' },
            { value: 3, label: 'Every Monday' },
            { value: 4, label: 'Every Tuesday' },
            { value: 5, label: 'Every Wednesday' },
            { value: 6, label: 'Every Thursday' },
            { value: 7, label: 'Every Friday' },
            { value: 8, label: 'Every Saturday' },
            { value: 9, label: 'Every Sunday' },
          ],
        },
      ],
    },
    {
      id: 'connection',
      title: 'Connection, Proxy, I2P & IP Filtering',
      subtitle: 'Listening port, connection limits, SOCKS/HTTP proxy, I2P, and IP blocklists',
      icon: <Network className="w-4 h-4" />,
      fields: [
        {
          key: 'bittorrent_protocol',
          label: 'Peer Connection Protocol',
          kind: 'select',
          options: [
            { value: 0, label: 'TCP and µTP' },
            { value: 1, label: 'TCP only' },
            { value: 2, label: 'µTP only' },
          ],
        },
        {
          key: 'listen_port',
          label: 'Port Used for Incoming Connections',
          kind: 'number',
          min: 1,
        },
        {
          key: 'random_port',
          label: 'Use Different Port on Each Startup',
          kind: 'boolean',
        },
        {
          key: 'upnp',
          label: 'Use UPnP / NAT-PMP Port Forwarding from Router',
          kind: 'boolean',
        },
        {
          key: 'max_connec',
          label: 'Global Maximum Number of Connections',
          kind: 'number',
        },
        {
          key: 'max_connec_per_torrent',
          label: 'Maximum Number of Connections per Torrent',
          kind: 'number',
        },
        {
          key: 'max_uploads',
          label: 'Global Maximum Number of Upload Slots',
          kind: 'number',
        },
        {
          key: 'max_uploads_per_torrent',
          label: 'Maximum Number of Upload Slots per Torrent',
          kind: 'number',
        },
        {
          key: 'proxy_type',
          label: 'Proxy Server Type',
          kind: 'select',
          options: [
            { value: 'None', label: 'None' },
            { value: 'SOCKS4', label: 'SOCKS4' },
            { value: 'SOCKS5', label: 'SOCKS5' },
            { value: 'HTTP', label: 'HTTP' },
          ],
        },
        {
          key: 'proxy_ip',
          label: 'Proxy Host / IP',
          kind: 'text',
          showWhen: (d) => d.proxy_type !== 'None' && d.proxy_type !== -1 && d.proxy_type !== 0,
        },
        {
          key: 'proxy_port',
          label: 'Proxy Port',
          kind: 'number',
          showWhen: (d) => d.proxy_type !== 'None' && d.proxy_type !== -1 && d.proxy_type !== 0,
        },
        {
          key: 'proxy_auth_enabled',
          label: 'Proxy Requires Authentication',
          kind: 'boolean',
          showWhen: (d) => d.proxy_type !== 'None' && d.proxy_type !== -1 && d.proxy_type !== 0,
        },
        {
          key: 'proxy_username',
          label: 'Proxy Username',
          kind: 'text',
          showWhen: (d) =>
            d.proxy_type !== 'None' &&
            d.proxy_type !== -1 &&
            d.proxy_type !== 0 &&
            Boolean(d.proxy_auth_enabled),
        },
        {
          key: 'proxy_password',
          label: 'Proxy Password',
          kind: 'password',
          showWhen: (d) =>
            d.proxy_type !== 'None' &&
            d.proxy_type !== -1 &&
            d.proxy_type !== 0 &&
            Boolean(d.proxy_auth_enabled),
        },
        {
          key: 'proxy_hostname_lookup',
          label: 'Perform Hostname Lookup via Proxy',
          kind: 'boolean',
          showWhen: (d) => d.proxy_type !== 'None' && d.proxy_type !== -1 && d.proxy_type !== 0,
        },
        {
          key: 'proxy_bittorrent',
          label: 'Use Proxy for BitTorrent Purposes',
          kind: 'boolean',
          showWhen: (d) => d.proxy_type !== 'None' && d.proxy_type !== -1 && d.proxy_type !== 0,
        },
        {
          key: 'proxy_peer_connections',
          label: 'Use Proxy for Peer Connections',
          kind: 'boolean',
          showWhen: (d) => d.proxy_type !== 'None' && d.proxy_type !== -1 && d.proxy_type !== 0,
        },
        {
          key: 'proxy_rss',
          label: 'Use Proxy for RSS Purposes',
          kind: 'boolean',
          showWhen: (d) => d.proxy_type !== 'None' && d.proxy_type !== -1 && d.proxy_type !== 0,
        },
        {
          key: 'proxy_misc',
          label: 'Use Proxy for General Purposes',
          kind: 'boolean',
          showWhen: (d) => d.proxy_type !== 'None' && d.proxy_type !== -1 && d.proxy_type !== 0,
        },
        {
          key: 'i2p_enabled',
          label: 'Enable I2P (Experimental)',
          kind: 'boolean',
        },
        {
          key: 'i2p_address',
          label: 'I2P SAM Host',
          kind: 'text',
          showWhen: (d) => Boolean(d.i2p_enabled),
        },
        {
          key: 'i2p_port',
          label: 'I2P SAM Port',
          kind: 'number',
          showWhen: (d) => Boolean(d.i2p_enabled),
        },
        {
          key: 'i2p_mixed_mode',
          label: 'I2P Mixed Mode',
          kind: 'boolean',
          showWhen: (d) => Boolean(d.i2p_enabled),
        },
        {
          key: 'ip_filter_enabled',
          label: 'Enable IP Filter (.dat, .p2p, .p2b)',
          kind: 'boolean',
        },
        {
          key: 'ip_filter_path',
          label: 'IP Filter File Path',
          kind: 'text',
          showWhen: (d) => Boolean(d.ip_filter_enabled),
        },
        {
          key: 'ip_filter_trackers',
          label: 'Apply IP Filter to Trackers',
          kind: 'boolean',
          showWhen: (d) => Boolean(d.ip_filter_enabled),
        },
        {
          key: 'banned_IPs',
          label: 'Manually Banned IP Addresses (one per line)',
          kind: 'textarea',
          placeholder: '192.0.2.1',
        },
      ],
    },
    {
      id: 'bittorrent',
      title: 'BitTorrent, Privacy, Queueing & Seeding',
      subtitle: 'DHT/PeX/LSD, encryption, anonymous mode, queue limits, seeding ratios, and default trackers',
      icon: <Shield className="w-4 h-4" />,
      fields: [
        {
          key: 'dht',
          label: 'Enable DHT (Decentralized Network)',
          desc: 'Find more peers without relying solely on trackers',
          kind: 'boolean',
        },
        {
          key: 'pex',
          label: 'Enable Peer Exchange (PeX)',
          desc: 'Share peer lists directly with connected peers',
          kind: 'boolean',
        },
        {
          key: 'lsd',
          label: 'Enable Local Peer Discovery (LSD)',
          desc: 'Discover peers on your local network',
          kind: 'boolean',
        },
        {
          key: 'encryption',
          label: 'Encryption Mode',
          kind: 'select',
          options: [
            { value: 0, label: 'Allow encryption' },
            { value: 1, label: 'Require encryption' },
            { value: 2, label: 'Disable encryption' },
          ],
        },
        {
          key: 'anonymous_mode',
          label: 'Enable Anonymous Mode',
          desc: 'Avoid sending client fingerprint and user-agent',
          kind: 'boolean',
        },
        {
          key: 'max_active_checking_torrents',
          label: 'Max Active Checking Torrents',
          kind: 'number',
          min: 1,
        },
        {
          key: 'queueing_enabled',
          label: 'Enable Torrent Queueing',
          desc: 'Limit active simultaneous downloads and uploads',
          kind: 'boolean',
        },
        {
          key: 'max_active_downloads',
          label: 'Maximum Active Downloads',
          kind: 'number',
          showWhen: (d) => Boolean(d.queueing_enabled),
        },
        {
          key: 'max_active_uploads',
          label: 'Maximum Active Uploads',
          kind: 'number',
          showWhen: (d) => Boolean(d.queueing_enabled),
        },
        {
          key: 'max_active_torrents',
          label: 'Maximum Active Torrents',
          kind: 'number',
          showWhen: (d) => Boolean(d.queueing_enabled),
        },
        {
          key: 'dont_count_slow_torrents',
          label: 'Do Not Count Slow Torrents in Queueing Limits',
          kind: 'boolean',
          showWhen: (d) => Boolean(d.queueing_enabled),
        },
        {
          key: 'slow_torrent_dl_rate_threshold',
          label: 'Slow Torrent Download Rate Threshold',
          unit: 'KiB/s',
          kind: 'number',
          showWhen: (d) => Boolean(d.queueing_enabled) && Boolean(d.dont_count_slow_torrents),
        },
        {
          key: 'slow_torrent_ul_rate_threshold',
          label: 'Slow Torrent Upload Rate Threshold',
          unit: 'KiB/s',
          kind: 'number',
          showWhen: (d) => Boolean(d.queueing_enabled) && Boolean(d.dont_count_slow_torrents),
        },
        {
          key: 'slow_torrent_inactive_timer',
          label: 'Torrent Inactivity Timer',
          unit: 'seconds',
          kind: 'number',
          showWhen: (d) => Boolean(d.queueing_enabled) && Boolean(d.dont_count_slow_torrents),
        },
        {
          key: 'max_ratio_enabled',
          label: 'Stop Seeding When Ratio Reaches Limit',
          kind: 'boolean',
        },
        {
          key: 'max_ratio',
          label: 'Max Share Ratio',
          kind: 'float',
          step: 0.1,
          min: 0,
          showWhen: (d) => Boolean(d.max_ratio_enabled),
        },
        {
          key: 'max_seeding_time_enabled',
          label: 'Stop Seeding After Total Seeding Time Limit',
          kind: 'boolean',
        },
        {
          key: 'max_seeding_time',
          label: 'Max Seeding Time',
          unit: 'minutes',
          kind: 'number',
          showWhen: (d) => Boolean(d.max_seeding_time_enabled),
        },
        {
          key: 'max_inactive_seeding_time_enabled',
          label: 'Stop Seeding After Inactive Seeding Time Limit',
          kind: 'boolean',
        },
        {
          key: 'max_inactive_seeding_time',
          label: 'Max Inactive Seeding Time',
          unit: 'minutes',
          kind: 'number',
          showWhen: (d) => Boolean(d.max_inactive_seeding_time_enabled),
        },
        {
          key: 'max_ratio_act',
          label: 'Action When Seeding Limit Is Reached',
          kind: 'select',
          options: [
            { value: 0, label: 'Stop / Pause torrent' },
            { value: 1, label: 'Remove torrent' },
            { value: 2, label: 'Enable super seeding' },
            { value: 3, label: 'Remove torrent and its files' },
          ],
        },
        {
          key: 'add_trackers_enabled',
          label: 'Automatically Append Trackers to New Downloads',
          kind: 'boolean',
        },
        {
          key: 'add_trackers',
          label: 'Trackers to Append (one URL per line)',
          kind: 'textarea',
          placeholder: 'udp://tracker.opentrackr.org:1337/announce',
          showWhen: (d) => Boolean(d.add_trackers_enabled),
        },
      ],
    },
    {
      id: 'webui',
      title: 'WebUI, Authentication, HTTPS & Dynamic DNS',
      subtitle: 'Credentials (username & password), port, alternative UI, TLS certs, security headers, and DynDNS',
      icon: <Globe className="w-4 h-4" />,
      fields: [
        {
          key: 'web_ui_username',
          label: 'WebUI Username',
          kind: 'text',
        },
        {
          key: 'web_ui_password',
          label: 'Change WebUI Password',
          desc: 'Write-only (qBittorrent never exposes the current password). Leave blank to keep existing password.',
          kind: 'password',
          placeholder: 'Enter new password…',
        },
        {
          key: 'web_ui_address',
          label: 'WebUI IP Address',
          desc: 'Use * to bind all interfaces',
          kind: 'text',
        },
        {
          key: 'web_ui_port',
          label: 'WebUI Port',
          kind: 'number',
          min: 1,
        },
        {
          key: 'web_ui_upnp',
          label: 'Use UPnP / NAT-PMP to Forward WebUI Port',
          kind: 'boolean',
        },
        {
          key: 'web_ui_domain_list',
          label: 'Allowed Server Domains',
          desc: 'Comma-separated list or * for all',
          kind: 'text',
        },
        {
          key: 'alternative_webui_enabled',
          label: 'Use Alternative WebUI',
          desc: 'Serve Material qBit from the folder below',
          kind: 'boolean',
        },
        {
          key: 'alternative_webui_path',
          label: 'Alternative WebUI Files Location',
          desc: 'Directory containing the public/ folder',
          kind: 'text',
          showWhen: (d) => Boolean(d.alternative_webui_enabled),
        },
        {
          key: 'bypass_local_auth',
          label: 'Bypass Authentication for Clients on Localhost',
          kind: 'boolean',
        },
        {
          key: 'bypass_auth_subnet_whitelist_enabled',
          label: 'Bypass Authentication for Clients in Whitelisted IP Subnets',
          kind: 'boolean',
        },
        {
          key: 'bypass_auth_subnet_whitelist',
          label: 'Whitelisted IP Subnets (CIDR, one per line)',
          kind: 'textarea',
          placeholder: '192.168.1.0/24\n10.0.0.0/8',
          showWhen: (d) => Boolean(d.bypass_auth_subnet_whitelist_enabled),
        },
        {
          key: 'use_https',
          label: 'Use HTTPS Instead of HTTP',
          kind: 'boolean',
        },
        {
          key: 'web_ui_https_cert_path',
          label: 'TLS Certificate Path (.crt / .pem)',
          kind: 'text',
          showWhen: (d) => Boolean(d.use_https),
        },
        {
          key: 'web_ui_https_key_path',
          label: 'TLS Private Key Path (.key)',
          kind: 'text',
          showWhen: (d) => Boolean(d.use_https),
        },
        {
          key: 'web_ui_max_auth_fail_count',
          label: 'Max Failed Login Attempts Before Ban',
          kind: 'number',
        },
        {
          key: 'web_ui_ban_duration',
          label: 'Ban Duration After Failed Logins',
          unit: 'seconds',
          kind: 'number',
        },
        {
          key: 'web_ui_session_timeout',
          label: 'WebUI Session Timeout',
          unit: 'seconds',
          kind: 'number',
        },
        {
          key: 'web_ui_clickjacking_protection_enabled',
          label: 'Enable Clickjacking Protection',
          kind: 'boolean',
        },
        {
          key: 'web_ui_csrf_protection_enabled',
          label: 'Enable Cross-Site Request Forgery (CSRF) Protection',
          kind: 'boolean',
        },
        {
          key: 'web_ui_secure_cookie_enabled',
          label: 'Enable Secure Flag for Session Cookie (HTTPS only)',
          kind: 'boolean',
        },
        {
          key: 'web_ui_host_header_validation_enabled',
          label: 'Enable Host Header Validation',
          kind: 'boolean',
        },
        {
          key: 'web_ui_use_custom_http_headers_enabled',
          label: 'Add Custom HTTP Headers',
          kind: 'boolean',
        },
        {
          key: 'web_ui_custom_http_headers',
          label: 'Custom HTTP Headers (Header: value, one per line)',
          kind: 'textarea',
          showWhen: (d) => Boolean(d.web_ui_use_custom_http_headers_enabled),
        },
        {
          key: 'web_ui_reverse_proxy_enabled',
          label: 'Enable Reverse Proxy Support',
          kind: 'boolean',
        },
        {
          key: 'web_ui_reverse_proxies_list',
          label: 'Trusted Reverse Proxy IP Addresses',
          kind: 'text',
          placeholder: '127.0.0.1; 172.17.0.1',
          showWhen: (d) => Boolean(d.web_ui_reverse_proxy_enabled),
        },
        {
          key: 'dyndns_enabled',
          label: 'Update My Dynamic Domain Name (DynDNS)',
          kind: 'boolean',
        },
        {
          key: 'dyndns_service',
          label: 'DynDNS Service',
          kind: 'select',
          showWhen: (d) => Boolean(d.dyndns_enabled),
          options: [
            { value: 0, label: 'DynDNS' },
            { value: 1, label: 'NO-IP' },
          ],
        },
        {
          key: 'dyndns_domain',
          label: 'DynDNS Domain Name',
          kind: 'text',
          showWhen: (d) => Boolean(d.dyndns_enabled),
        },
        {
          key: 'dyndns_username',
          label: 'DynDNS Username',
          kind: 'text',
          showWhen: (d) => Boolean(d.dyndns_enabled),
        },
        {
          key: 'dyndns_password',
          label: 'DynDNS Password',
          kind: 'password',
          showWhen: (d) => Boolean(d.dyndns_enabled),
        },
      ],
    },
    {
      id: 'rss',
      title: 'RSS Reader & Auto-Downloader',
      subtitle: 'Feed fetching intervals and smart episode auto-downloading',
      icon: <Rss className="w-4 h-4" />,
      fields: [
        {
          key: 'rss_processing_enabled',
          label: 'Enable Fetching RSS Feeds',
          kind: 'boolean',
        },
        {
          key: 'rss_refresh_interval',
          label: 'Feeds Refresh Interval',
          unit: 'minutes',
          kind: 'number',
        },
        {
          key: 'rss_fetch_delay',
          label: 'Same Host Request Delay',
          unit: 'seconds',
          kind: 'number',
        },
        {
          key: 'rss_max_articles_per_feed',
          label: 'Max Articles Per Feed',
          kind: 'number',
        },
        {
          key: 'rss_auto_downloading_enabled',
          label: 'Enable Auto-Downloading of RSS Torrents',
          kind: 'boolean',
        },
        {
          key: 'rss_download_repack_proper_episodes',
          label: 'Download REPACK/PROPER Episodes',
          kind: 'boolean',
        },
        {
          key: 'rss_smart_episode_filters',
          label: 'Smart Episode Filters (regex, one per line)',
          kind: 'textarea',
        },
      ],
    },
    {
      id: 'engine',
      title: 'qBittorrent Engine, Logging & libtorrent',
      subtitle: 'VPN network interface binding, logging, disk I/O cache/threads, buffers, trackers, and protocol tuning',
      icon: <Cpu className="w-4 h-4" />,
      fields: [
        {
          key: 'current_network_interface',
          label: 'Network Interface (VPN Kill-Switch Binding)',
          desc: 'Bind all BitTorrent traffic exclusively to this interface',
          kind: 'select',
          options: ifaceOptions,
        },
        {
          key: 'current_interface_address',
          label: 'Optional IP Address to Bind To',
          desc: 'Leave empty for all addresses on the chosen interface',
          kind: 'text',
          placeholder: 'All addresses',
        },
        {
          key: 'resume_data_storage_type',
          label: 'Resume Data Storage Type',
          kind: 'select',
          options: [
            { value: 'Legacy', label: 'Fastresume files (Legacy)' },
            { value: 'SQLite', label: 'SQLite database (recommended for large libraries)' },
          ],
        },
        {
          key: 'memory_working_set_limit',
          label: 'Physical Memory (RAM) Usage Limit',
          unit: 'MiB',
          kind: 'number',
        },
        {
          key: 'save_resume_data_interval',
          label: 'Save Resume Data Interval',
          unit: 'minutes',
          kind: 'number',
        },
        {
          key: 'refresh_interval',
          label: 'Server Transfer Refresh Interval',
          unit: 'ms',
          kind: 'number',
        },
        {
          key: 'recheck_completed_torrents',
          label: 'Recheck Torrents on Completion',
          kind: 'boolean',
        },
        {
          key: 'resolve_peer_countries',
          label: 'Resolve Peer Countries',
          kind: 'boolean',
        },
        {
          key: 'reannounce_when_address_changed',
          label: 'Reannounce to All Trackers When IP or Port Changed',
          kind: 'boolean',
        },
        {
          key: 'file_log_enabled',
          label: 'Save Execution Log to File',
          kind: 'boolean',
        },
        {
          key: 'file_log_path',
          label: 'Execution Log File Directory',
          kind: 'text',
          showWhen: (d) => Boolean(d.file_log_enabled),
        },
        {
          key: 'file_log_backup_enabled',
          label: 'Backup Log File After Reaching Size Limit',
          kind: 'boolean',
          showWhen: (d) => Boolean(d.file_log_enabled),
        },
        {
          key: 'file_log_max_size',
          label: 'Max Log File Size',
          unit: 'KiB',
          kind: 'number',
          showWhen: (d) => Boolean(d.file_log_enabled) && Boolean(d.file_log_backup_enabled),
        },
        {
          key: 'file_log_delete_old',
          label: 'Delete Backup Logs Older Than Age Limit',
          kind: 'boolean',
          showWhen: (d) => Boolean(d.file_log_enabled),
        },
        {
          key: 'file_log_age',
          label: 'Backup Log Retention Age',
          kind: 'number',
          showWhen: (d) => Boolean(d.file_log_enabled) && Boolean(d.file_log_delete_old),
        },
        {
          key: 'async_io_threads',
          label: 'Asynchronous I/O Threads',
          kind: 'number',
        },
        {
          key: 'hashing_threads',
          label: 'Hashing Threads',
          kind: 'number',
        },
        {
          key: 'file_pool_size',
          label: 'File Pool Size',
          kind: 'number',
        },
        {
          key: 'checking_memory_use',
          label: 'Outstanding Memory When Checking Torrents',
          unit: 'MiB',
          kind: 'number',
        },
        {
          key: 'disk_cache',
          label: 'Disk Cache (-1 = Auto, 0 = Disabled)',
          unit: 'MiB',
          kind: 'number',
        },
        {
          key: 'disk_cache_ttl',
          label: 'Disk Cache Expiry Interval',
          unit: 'seconds',
          kind: 'number',
        },
        {
          key: 'disk_queue_size',
          label: 'Disk Queue Size',
          unit: 'bytes',
          kind: 'number',
        },
        {
          key: 'disk_io_type',
          label: 'Disk IO Type',
          kind: 'select',
          options: [
            { value: 0, label: 'Default' },
            { value: 1, label: 'Memory mapped files' },
            { value: 2, label: 'POSIX-compliant' },
          ],
        },
        {
          key: 'disk_io_read_mode',
          label: 'Disk IO Read Mode',
          kind: 'select',
          options: [
            { value: 0, label: 'Disable OS cache' },
            { value: 1, label: 'Enable OS cache' },
          ],
        },
        {
          key: 'disk_io_write_mode',
          label: 'Disk IO Write Mode',
          kind: 'select',
          options: [
            { value: 0, label: 'Disable OS cache' },
            { value: 1, label: 'Enable OS cache' },
            { value: 2, label: 'Write-through' },
          ],
        },
        {
          key: 'enable_coalesce_read_write',
          label: 'Coalesce Reads & Writes',
          kind: 'boolean',
        },
        {
          key: 'enable_piece_extent_affinity',
          label: 'Use Piece Extent Affinity',
          kind: 'boolean',
        },
        {
          key: 'enable_upload_suggestions',
          label: 'Send Upload Piece Suggestions',
          kind: 'boolean',
        },
        {
          key: 'send_buffer_watermark',
          label: 'Send Buffer Watermark',
          unit: 'KiB',
          kind: 'number',
        },
        {
          key: 'send_buffer_low_watermark',
          label: 'Send Buffer Low Watermark',
          unit: 'KiB',
          kind: 'number',
        },
        {
          key: 'send_buffer_watermark_factor',
          label: 'Send Buffer Watermark Factor',
          unit: '%',
          kind: 'number',
        },
        {
          key: 'connection_speed',
          label: 'Outgoing Connections per Second',
          kind: 'number',
        },
        {
          key: 'socket_backlog_size',
          label: 'Socket Backlog Size',
          kind: 'number',
        },
        {
          key: 'socket_send_buffer_size',
          label: 'Socket Send Buffer Size (0 = OS default)',
          unit: 'bytes',
          kind: 'number',
        },
        {
          key: 'socket_receive_buffer_size',
          label: 'Socket Receive Buffer Size (0 = OS default)',
          unit: 'bytes',
          kind: 'number',
        },
        {
          key: 'outgoing_ports_min',
          label: 'Outgoing Ports (Min, 0 = Disabled)',
          kind: 'number',
        },
        {
          key: 'outgoing_ports_max',
          label: 'Outgoing Ports (Max, 0 = Disabled)',
          kind: 'number',
        },
        {
          key: 'upnp_lease_duration',
          label: 'UPnP Lease Duration (0 = Permanent)',
          unit: 'seconds',
          kind: 'number',
        },
        {
          key: 'peer_tos',
          label: 'Type of Service (ToS) for Connections to Peers',
          kind: 'number',
        },
        {
          key: 'utp_tcp_mixed_mode',
          label: 'µTP-TCP Mixed Mode Algorithm',
          kind: 'select',
          options: [
            { value: 0, label: 'Prefer TCP' },
            { value: 1, label: 'Peer proportional (throttles TCP)' },
          ],
        },
        {
          key: 'idn_support_enabled',
          label: 'Support Internationalized Domain Name (IDN)',
          kind: 'boolean',
        },
        {
          key: 'enable_multi_connections_from_same_ip',
          label: 'Allow Multiple Connections from Same IP Address',
          kind: 'boolean',
        },
        {
          key: 'validate_https_tracker_certificate',
          label: 'Validate HTTPS Tracker Certificates',
          kind: 'boolean',
        },
        {
          key: 'ssrf_mitigation',
          label: 'Server-Side Request Forgery (SSRF) Mitigation',
          kind: 'boolean',
        },
        {
          key: 'block_peers_on_privileged_ports',
          label: 'Disallow Connection to Peers on Privileged Ports',
          kind: 'boolean',
        },
        {
          key: 'enable_embedded_tracker',
          label: 'Enable Embedded Tracker',
          kind: 'boolean',
        },
        {
          key: 'embedded_tracker_port',
          label: 'Embedded Tracker Port',
          kind: 'number',
          showWhen: (d) => Boolean(d.enable_embedded_tracker),
        },
        {
          key: 'embedded_tracker_port_forwarding',
          label: 'Enable Port Forwarding for Embedded Tracker',
          kind: 'boolean',
          showWhen: (d) => Boolean(d.enable_embedded_tracker),
        },
        {
          key: 'upload_slots_behavior',
          label: 'Upload Slots Behavior',
          kind: 'select',
          options: [
            { value: 0, label: 'Fixed slots' },
            { value: 1, label: 'Upload rate based' },
          ],
        },
        {
          key: 'upload_choking_algorithm',
          label: 'Upload Choking Algorithm',
          kind: 'select',
          options: [
            { value: 0, label: 'Round-robin' },
            { value: 1, label: 'Fastest upload' },
            { value: 2, label: 'Anti-leech' },
          ],
        },
        {
          key: 'announce_to_all_trackers',
          label: 'Always Announce to All Trackers in a Tier',
          kind: 'boolean',
        },
        {
          key: 'announce_to_all_tiers',
          label: 'Always Announce to All Tiers',
          kind: 'boolean',
        },
        {
          key: 'announce_ip',
          label: 'IP Address Reported to Trackers',
          kind: 'text',
          placeholder: 'Optional public IP',
        },
        {
          key: 'max_concurrent_http_announces',
          label: 'Max Concurrent HTTP Announces',
          kind: 'number',
        },
        {
          key: 'stop_tracker_timeout',
          label: 'Stop Tracker Timeout',
          unit: 'seconds',
          kind: 'number',
        },
        {
          key: 'peer_turnover',
          label: 'Peer Turnover Disconnect Percentage',
          unit: '%',
          kind: 'number',
        },
        {
          key: 'peer_turnover_cutoff',
          label: 'Peer Turnover Threshold Percentage',
          unit: '%',
          kind: 'number',
        },
        {
          key: 'peer_turnover_interval',
          label: 'Peer Turnover Disconnect Interval',
          unit: 'seconds',
          kind: 'number',
        },
        {
          key: 'request_queue_size',
          label: 'Max Outstanding Requests to a Single Peer',
          kind: 'number',
        },
        {
          key: 'bdecode_depth_limit',
          label: 'Bdecode Depth Limit',
          kind: 'number',
        },
        {
          key: 'bdecode_token_limit',
          label: 'Bdecode Token Limit',
          kind: 'number',
        },
      ],
    },
  ];
}

function humanizeKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\b(Ip|Ips|Url|Ssl|Tls|Http|Https|Dns|Smtp|Rss|Utp|Tcp|Io|Tmm|Dht|Pex|Lsd|Ui|Idn|Ssrf|I2p)\b/g, (m) =>
      m.toUpperCase()
    );
}

export const AdvancedSettings: React.FC<{
  original: AppPreferences;
  draft: AppPreferences;
  netInterfaces: Array<{ name: string; value: string }>;
  onChange: (key: string, value: unknown) => void;
}> = ({ original, draft, netInterfaces, onChange }) => {
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState<string>('all');

  const sections = useMemo(() => buildAllSections(netInterfaces), [netInterfaces]);

  const extraKeys = useMemo(() => {
    const known = new Set<string>(['web_ui_password_pbkdf2']);
    for (const s of sections) {
      for (const f of s.fields) known.add(f.key);
    }
    return Object.keys(draft)
      .filter((k) => !known.has(k))
      .sort((a, b) => a.localeCompare(b));
  }, [draft, sections]);

  const q = query.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    return sections
      .filter((sec) => activeCat === 'all' || activeCat === sec.id)
      .map((sec) => {
        const visibleFields = sec.fields.filter((f) => {
          if (f.showWhen && !f.showWhen(draft)) return false;
          if (!q) return true;
          return `${f.label} ${f.desc ?? ''} ${f.key} ${sec.title}`.toLowerCase().includes(q);
        });
        return { ...sec, fields: visibleFields };
      })
      .filter((sec) => sec.fields.length > 0);
  }, [sections, activeCat, draft, q]);

  const filteredExtraKeys = useMemo(() => {
    if (activeCat !== 'all' && activeCat !== 'other') return [];
    if (!q) return extraKeys;
    return extraKeys.filter((k) => `${k} ${humanizeKey(k)}`.toLowerCase().includes(q));
  }, [extraKeys, activeCat, q]);

  const totalMatches =
    filteredSections.reduce((acc, s) => acc + s.fields.length, 0) + filteredExtraKeys.length;

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-surface-container border border-outline-variant p-3.5 space-y-3 m3-elev-1">
        <div className="relative">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all qBittorrent settings (e.g. password, interface, proxy, disk, rss, ssl, ratio, i2p)…"
            className="w-full h-10 pl-10 pr-9 rounded-full bg-surface-low border border-outline-variant text-xs text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:border-primary"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-high cursor-pointer"
              aria-label="Clear filter"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {[
            { id: 'all', label: 'All Sections' },
            ...sections.map((s) => ({ id: s.id, label: s.title.split(',')[0].split('&')[0].trim() })),
            ...(extraKeys.length > 0 ? [{ id: 'other', label: `All Other (${extraKeys.length})` }] : []),
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setActiveCat(pill.id)}
              className={`m3-state px-3 h-7 rounded-full text-[11px] font-medium whitespace-nowrap cursor-pointer border ${
                activeCat === pill.id
                  ? 'bg-primary-container text-on-primary-container border-primary/40 font-semibold'
                  : 'bg-surface-low text-on-surface-variant border-outline-variant hover:bg-surface-high hover:text-on-surface'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {totalMatches === 0 ? (
        <div className="rounded-3xl bg-surface-container border border-outline-variant p-10 text-center text-xs text-on-surface-variant">
          No qBittorrent preferences matched "{query}".
        </div>
      ) : (
        <>
          {filteredSections.map((sec) => (
            <section
              key={sec.id}
              className="rounded-3xl bg-surface-container border border-outline-variant overflow-hidden m3-elev-1"
            >
              <div className="px-5 py-3.5 bg-surface-low/80 border-b border-outline-variant flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-primary">{sec.icon}</span>
                  <div>
                    <div className="text-sm font-semibold text-on-surface">{sec.title}</div>
                    <div className="text-[11px] text-on-surface-variant">{sec.subtitle}</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-high text-on-surface-variant">
                  {sec.fields.length}
                </span>
              </div>

              <div className="divide-y divide-outline-variant/60">
                {sec.fields.map((field) => {
                  const val = draft[field.key];
                  const isModified = JSON.stringify(val) !== JSON.stringify(original[field.key]);
                  return (
                    <AdvancedFieldRow
                      key={field.key}
                      field={field}
                      value={val}
                      modified={isModified}
                      onChange={(nextVal) => onChange(field.key, nextVal)}
                    />
                  );
                })}
              </div>
            </section>
          ))}

          {filteredExtraKeys.length > 0 && (
            <section className="rounded-3xl bg-surface-container border border-outline-variant overflow-hidden m3-elev-1">
              <div className="px-5 py-3.5 bg-surface-low/80 border-b border-outline-variant flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-primary">
                    <Sliders className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-on-surface">
                      All Other Server Preferences
                    </div>
                    <div className="text-[11px] text-on-surface-variant">
                      Additional raw preferences exposed by your qBittorrent version
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-high text-on-surface-variant">
                  {filteredExtraKeys.length}
                </span>
              </div>

              <div className="divide-y divide-outline-variant/60">
                {filteredExtraKeys.map((key) => {
                  const val = draft[key];
                  const isModified = JSON.stringify(val) !== JSON.stringify(original[key]);
                  return (
                    <DynamicPrefRow
                      key={key}
                      prefKey={key}
                      value={val}
                      modified={isModified}
                      onChange={(nextVal) => onChange(key, nextVal)}
                    />
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

const AdvancedFieldRow: React.FC<{
  field: SettingFieldDef;
  value: unknown;
  modified: boolean;
  onChange: (val: unknown) => void;
}> = ({ field, value, modified, onChange }) => {
  const labelBlock = (
    <div className="min-w-0">
      <div className="text-xs font-medium text-on-surface flex items-center gap-1.5">
        {modified && <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" title="Modified" />}
        <span>{field.label}</span>
        {field.unit && (
          <span className="text-[10px] font-mono text-on-surface-variant">({field.unit})</span>
        )}
      </div>
      {field.desc && <div className="text-[11px] text-on-surface-variant mt-0.5">{field.desc}</div>}
      <div className="text-[10px] font-mono text-on-surface-variant/55 mt-0.5">{field.key}</div>
    </div>
  );

  if (field.kind === 'boolean') {
    return (
      <div className="flex items-center justify-between gap-4 px-5 py-3">
        {labelBlock}
        <M3Switch checked={Boolean(value)} onChange={(v) => onChange(v)} label={field.label} />
      </div>
    );
  }

  if (field.kind === 'textarea') {
    return (
      <div className="px-5 py-3 space-y-2">
        {labelBlock}
        <textarea
          rows={3}
          value={typeof value === 'string' ? value : ''}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full p-3 rounded-2xl bg-surface-low border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary resize-y"
        />
      </div>
    );
  }

  if (field.kind === 'select') {
    const strVal = value === undefined || value === null ? '' : String(value);
    const opts = field.options ?? [];
    const hasCurrent = opts.some((o) => String(o.value) === strVal);

    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-5 py-3">
        {labelBlock}
        <select
          value={strVal}
          onChange={(e) => {
            const raw = e.target.value;
            const matched = opts.find((o) => String(o.value) === raw);
            onChange(matched ? matched.value : raw);
          }}
          className="w-full sm:w-72 h-9 px-3 rounded-xl bg-surface-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary shrink-0"
        >
          {!hasCurrent && strVal !== '' && <option value={strVal}>{strVal}</option>}
          {opts.map((o) => (
            <option key={String(o.value)} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (field.kind === 'kib') {
    const kibVal = typeof value === 'number' ? Math.round(value / KiB) : 0;
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-5 py-3">
        {labelBlock}
        <input
          type="number"
          min={field.min ?? 0}
          value={kibVal}
          onChange={(e) => {
            const parsed = parseInt(e.target.value, 10);
            onChange(Number.isFinite(parsed) ? Math.max(0, parsed) * KiB : 0);
          }}
          className="w-full sm:w-44 h-9 px-3 rounded-xl bg-surface-low border border-outline-variant text-xs font-mono tabular-nums text-on-surface focus:outline-none focus:border-primary shrink-0"
        />
      </div>
    );
  }

  if (field.kind === 'number' || field.kind === 'float') {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-5 py-3">
        {labelBlock}
        <input
          type="number"
          step={field.step ?? (field.kind === 'float' ? 0.1 : 1)}
          min={field.min}
          value={typeof value === 'number' ? value : 0}
          onChange={(e) => {
            const parsed =
              field.kind === 'float' ? parseFloat(e.target.value) : parseInt(e.target.value, 10);
            onChange(Number.isFinite(parsed) ? parsed : 0);
          }}
          className="w-full sm:w-44 h-9 px-3 rounded-xl bg-surface-low border border-outline-variant text-xs font-mono tabular-nums text-on-surface focus:outline-none focus:border-primary shrink-0"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-5 py-3">
      {labelBlock}
      <input
        type={field.kind === 'password' ? 'password' : 'text'}
        autoComplete={field.kind === 'password' ? 'new-password' : 'off'}
        value={typeof value === 'string' ? value : value == null ? '' : String(value)}
        placeholder={field.placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full sm:w-72 h-9 px-3 rounded-xl bg-surface-low border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary shrink-0"
      />
    </div>
  );
};

const DynamicPrefRow: React.FC<{
  prefKey: string;
  value: unknown;
  modified: boolean;
  onChange: (val: unknown) => void;
}> = ({ prefKey, value, modified, onChange }) => {
  const labelBlock = (
    <div className="min-w-0">
      <div className="text-xs font-medium text-on-surface flex items-center gap-1.5">
        {modified && <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />}
        <span>{humanizeKey(prefKey)}</span>
      </div>
      <div className="text-[10px] font-mono text-on-surface-variant/60 mt-0.5">{prefKey}</div>
    </div>
  );

  if (typeof value === 'boolean') {
    return (
      <div className="flex items-center justify-between gap-4 px-5 py-3">
        {labelBlock}
        <M3Switch checked={value} onChange={(v) => onChange(v)} label={prefKey} />
      </div>
    );
  }

  if (typeof value === 'number') {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-5 py-3">
        {labelBlock}
        <input
          type="number"
          step="any"
          value={value}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            onChange(Number.isFinite(parsed) ? parsed : 0);
          }}
          className="w-full sm:w-44 h-9 px-3 rounded-xl bg-surface-low border border-outline-variant text-xs font-mono tabular-nums text-on-surface focus:outline-none focus:border-primary shrink-0"
        />
      </div>
    );
  }

  if (typeof value === 'object' && value !== null) {
    return (
      <div className="px-5 py-3 space-y-2">
        {labelBlock}
        <textarea
          rows={3}
          defaultValue={JSON.stringify(value, null, 2)}
          onBlur={(e) => {
            try {
              onChange(JSON.parse(e.target.value));
            } catch {
              // keep previous valid JSON on syntax error
            }
          }}
          className="w-full p-3 rounded-2xl bg-surface-low border border-outline-variant text-[11px] font-mono text-on-surface focus:outline-none focus:border-primary resize-y"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-5 py-3">
      {labelBlock}
      <input
        type="text"
        value={value == null ? '' : String(value)}
        onChange={(e) => onChange(e.target.value)}
        className="w-full sm:w-72 h-9 px-3 rounded-xl bg-surface-low border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary shrink-0"
      />
    </div>
  );
};
