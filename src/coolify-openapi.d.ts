// Generated from Coolify commit f55221789d0f39a1157de2e4728b5538cb916d33 by pnpm generate:openapi.

export interface paths {
  "/deploy": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Deploy
     * @description Deploy by tag or UUID using query parameters or a JSON body.
     */
    post: operations["deploy-by-tag-or-uuid"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/deployments/{uuid}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Get
     * @description Get deployment by UUID.
     */
    get: operations["get-deployment-by-uuid"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: {
    DatabaseImportRequest:
      | {
          /** @enum {string} */
          source: "upload";
          /** Format: uuid */
          upload_id: string;
          /** @default false */
          dump_all: boolean;
          /**
           * @description Drop matching PostgreSQL objects before restoring a single-database archive.
           * @default false
           */
          replace_existing: boolean;
          /**
           * @description Restore object owners and privileges from a single-database PostgreSQL archive. By default they are skipped, because the roles of another server usually do not exist.
           * @default false
           */
          keep_owners: boolean;
          /**
           * @description MySQL and MariaDB backups containing all databases: also restore the mysql system database (users, passwords, and privileges). By default the system databases are skipped, so the database keeps its own users and passwords.
           * @default false
           */
          restore_mysql_users: boolean;
          /**
           * @description SQLite: the database file to restore into. Must be one of the database files. Defaults to the file named in the backup file name, else the first file.
           * @example app.db
           */
          sqlite_database?: string;
        }
      | {
          /** @enum {string} */
          source: "s3";
          s3_storage_uuid: string;
          path: string;
          /** @default false */
          dump_all: boolean;
          /**
           * @description Drop matching PostgreSQL objects before restoring a single-database archive.
           * @default false
           */
          replace_existing: boolean;
          /**
           * @description Restore object owners and privileges from a single-database PostgreSQL archive. By default they are skipped, because the roles of another server usually do not exist.
           * @default false
           */
          keep_owners: boolean;
          /**
           * @description MySQL and MariaDB backups containing all databases: also restore the mysql system database (users, passwords, and privileges). By default the system databases are skipped, so the database keeps its own users and passwords.
           * @default false
           */
          restore_mysql_users: boolean;
          /**
           * @description SQLite: the database file to restore into. Must be one of the database files. Defaults to the file named in the backup file name, else the first file.
           * @example app.db
           */
          sqlite_database?: string;
        }
      | {
          /** @enum {string} */
          source: "server";
          /** @example /var/backups/database.sql.gz */
          path: string;
          /** @default false */
          dump_all: boolean;
          /**
           * @description Drop matching PostgreSQL objects before restoring a single-database archive.
           * @default false
           */
          replace_existing: boolean;
          /**
           * @description Restore object owners and privileges from a single-database PostgreSQL archive. By default they are skipped, because the roles of another server usually do not exist.
           * @default false
           */
          keep_owners: boolean;
          /**
           * @description MySQL and MariaDB backups containing all databases: also restore the mysql system database (users, passwords, and privileges). By default the system databases are skipped, so the database keeps its own users and passwords.
           * @default false
           */
          restore_mysql_users: boolean;
          /**
           * @description SQLite: the database file to restore into. Must be one of the database files. Defaults to the file named in the backup file name, else the first file.
           * @example app.db
           */
          sqlite_database?: string;
        };
    DatabaseImportStatus: {
      id?: number;
      /** @enum {string} */
      status?: "queued" | "in_progress" | "finished" | "error" | "killed" | "cancelled" | "closed";
      exit_code?: number | null;
      output?: string;
      /** Format: date-time */
      created_at?: string;
      /** Format: date-time */
      updated_at?: string;
      /** Format: date-time */
      finished_at?: string | null;
    };
    /** @description Standalone database. The fields that start with an engine name (for example postgres_ or redis_) are only returned for that engine. Passwords, connection URLs and init_scripts are only returned for tokens with the read:sensitive or root ability. */
    Database: {
      uuid?: string;
      name?: string;
      description?: string | null;
      /** @enum {string} */
      database_type?:
        | "standalone-postgresql"
        | "standalone-redis"
        | "standalone-mongodb"
        | "standalone-mysql"
        | "standalone-mariadb"
        | "standalone-keydb"
        | "standalone-dragonfly"
        | "standalone-clickhouse"
        | "standalone-sqlite";
      image?: string;
      /** @description Container status and health, for example running:healthy or exited:unhealthy. */
      status?: string;
      /** @description True when the server of the database is reachable and usable. */
      server_status?: boolean;
      environment_id?: number;
      /** @description Only returned by GET /databases/{uuid}. Includes the project. */
      environment?: components["schemas"]["Environment"];
      destination_id?: number;
      destination_type?: string;
      /** @description Docker network destination of the database, with its server. */
      destination?: {
        uuid?: string;
        name?: string;
        network?: string;
        server_id?: number;
        server?: components["schemas"]["Server"];
        /** Format: date-time */
        created_at?: string;
        /** Format: date-time */
        updated_at?: string;
      };
      /** @description Not returned for SQLite. */
      is_public?: boolean;
      /** @description Not returned for SQLite. */
      public_port?: number | null;
      /** @description Proxy timeout of the public port in seconds. Not returned for SQLite. */
      public_port_timeout?: number | null;
      /** @description Comma-separated host:container port mappings. Not returned for SQLite. */
      ports_mappings?: string | null;
      /** @description Not returned for ClickHouse and SQLite. */
      enable_ssl?: boolean;
      /** @description PostgreSQL, MongoDB and MySQL only. */
      ssl_mode?: string | null;
      /** @description Connection URL inside the Docker network. Contains the password. Not returned for SQLite. */
      internal_db_url?: string | null;
      /** @description Public connection URL, when the database is public. Contains the password. Not returned for SQLite. */
      external_db_url?: string | null;
      /** @description PostgreSQL only. */
      init_scripts?:
        | {
            index?: number;
            filename?: string;
            content?: string;
          }[]
        | null;
      custom_docker_run_options?: string | null;
      is_log_drain_enabled?: boolean;
      /** @description Not returned for MariaDB. */
      is_include_timestamps?: boolean;
      include_coolify_default_variables?: boolean;
      redact_all_env_values_in_logs?: boolean;
      health_check_enabled?: boolean;
      health_check_interval?: number;
      health_check_timeout?: number;
      health_check_retries?: number;
      health_check_start_period?: number;
      limits_memory?: string;
      limits_memory_swap?: string;
      limits_memory_swappiness?: number;
      limits_memory_reservation?: string;
      limits_cpus?: string;
      limits_cpuset?: string | null;
      limits_cpu_shares?: number;
      /** @description Internal hash that Coolify uses to find configuration changes that need a restart. It changes only when the database starts, so do not use it to compare configurations. */
      config_hash?: string | null;
      restart_count?: number;
      /** Format: date-time */
      last_restart_at?: string | null;
      last_restart_type?: string | null;
      last_online_at?: string | null;
      /** Format: date-time */
      started_at?: string | null;
      /** @description Only returned by GET /databases. The scheduled backups of the database, as returned by GET /databases/{uuid}/backups. */
      backup_configs?: Record<string, never>[];
      postgres_user?: string;
      /** Format: password */
      postgres_password?: string;
      postgres_db?: string;
      postgres_initdb_args?: string | null;
      postgres_host_auth_method?: string | null;
      postgres_conf?: string | null;
      /** Format: password */
      redis_password?: string;
      redis_conf?: string | null;
      mongo_initdb_root_username?: string;
      /** Format: password */
      mongo_initdb_root_password?: string;
      mongo_initdb_database?: string;
      mongo_conf?: string | null;
      mysql_user?: string;
      /** Format: password */
      mysql_password?: string;
      /** Format: password */
      mysql_root_password?: string;
      mysql_database?: string;
      mysql_conf?: string | null;
      mariadb_user?: string;
      /** Format: password */
      mariadb_password?: string;
      /** Format: password */
      mariadb_root_password?: string;
      mariadb_database?: string;
      mariadb_conf?: string | null;
      /** Format: password */
      keydb_password?: string;
      keydb_conf?: string | null;
      /** Format: password */
      dragonfly_password?: string;
      clickhouse_admin_user?: string;
      /** Format: password */
      clickhouse_admin_password?: string;
      clickhouse_db?: string;
      /** @description Comma-separated SQLite database file names. */
      sqlite_databases?: string;
      /** Format: date-time */
      created_at?: string;
      /** Format: date-time */
      updated_at?: string;
      /** Format: date-time */
      deleted_at?: string | null;
    };
    /** @description Security status of a resource from image scanning. */
    SecurityStatus: {
      /** @enum {string} */
      status?: "update_now" | "update_available" | "no_fix" | "check_needed" | "ok" | "not_checked";
      label?: string;
      /** @description What to do, as the UI shows it. */
      action?: string | null;
      check_reason?: string | null;
      problem_count?: number;
      exploited_count?: number;
      any_exploited?: boolean;
      critical_count?: number;
      high_count?: number;
      medium_count?: number;
      /** @description The end-of-life OS of the image. */
      eol?: Record<string, never> | null;
      /** Format: date-time */
      checked_at?: string | null;
      actions?: {
        type?: string;
        sentence?: string;
        target?: string | null;
        copy?: string | null;
        image?: string | null;
        ref?: string | null;
      }[];
    };
    /** @description Image scan results of a resource. */
    ResourceVulnerabilities: {
      uuid?: string;
      /** @enum {string} */
      type?: "application" | "service" | "database";
      /**
       * @description Why the resource is not scanned. Null when it is scanned.
       * @enum {string|null}
       */
      off_reason?: "server" | "application" | null;
      security?: components["schemas"]["SecurityStatus"] | null;
      images?: {
        scan_uuid?: string;
        /** @description The application, database, or service application or database that runs the image. */
        owner_uuid?: string;
        image_ref?: string;
        /** @enum {string} */
        scan_status?: "queued" | "running" | "completed" | "failed";
        error_code?: string | null;
        /** Format: date-time */
        scanned_at?: string | null;
        truncated?: boolean;
        security_status?: string;
      }[];
      findings?: {
        id?: string;
        display_id?: string;
        aliases?: string[];
        title?: string;
        /** @enum {string} */
        severity?: "critical" | "high" | "medium" | "low" | "unknown";
        package?: string;
        version?: string;
        package_type?: string;
        fixed_in?: string | null;
        /**
         * @description fixed: a fix is available upstream.
         * @enum {string}
         */
        state?: "fixed" | "no_fix" | "ignored";
        ignore?: Record<string, never> | null;
        /** @description Listed in the CISA Known Exploited Vulnerabilities catalog. */
        kev?: boolean;
        epss?: number | null;
        risk?: number | null;
        cvss_score?: number | null;
        advisory_url?: string | null;
        image_ref?: string;
        owner_uuid?: string;
      }[];
      pagination?: {
        page?: number;
        per_page?: number;
        total?: number;
      };
    };
    ApplicationPreview: {
      uuid?: string;
      pull_request_id?: number;
      pull_request_html_url?: string | null;
      git_type?: string | null;
      status?: string;
      domains?: string | null;
      docker_compose_domains?:
        | {
            name?: string;
            domain?: string | null;
            redirect?: string | null;
          }[]
        | null;
      domain_port_overrides?: Record<string, never> | null;
      docker_registry_image_tag?: string | null;
      last_online_at?: string | null;
      created_at?: string;
      updated_at?: string;
    };
    ApplicationPreviewDeployment: {
      message?: string;
      deployment_uuid?: string | null;
      preview?: components["schemas"]["ApplicationPreview"];
    };
    /** @description DNS record that Coolify manages at a DNS provider. */
    ManagedDnsRecord: {
      uuid?: string;
      hostname?: string;
      /** @enum {string} */
      type?: "A" | "AAAA";
      /** @description Server IP address that the record points to. */
      address?: string;
      /** @description Coolify created the record, so it can delete it. */
      owned?: boolean;
      integration_token_uuid?: string;
    };
    /** @description DNS providers and managed records for the domains of a resource. */
    ResourceDnsStatus: {
      /** @description Address of a new record when none is given: the first public server address. Null when the server has no public address. */
      default_address?: string | null;
      public_addresses?: string[];
      hostnames?: {
        hostname?: string;
        providers?: {
          integration_token_uuid?: string;
          integration_token_name?: string;
          zone?: string;
          automatic_dns?: boolean;
          proxied_dns?: boolean;
        }[];
        records?: components["schemas"]["ManagedDnsRecord"][];
      }[];
    };
    CreateDnsRecordRequest: {
      /** @description A saved domain of the resource. */
      hostname: string;
      /** @description Cloudflare token to use. Required when several tokens manage the zone of the hostname. */
      integration_token_uuid?: string;
      /** @description A public address of the server. Default: default_address of the DNS status. */
      address?: string;
    };
    ReplaceDnsRecordRequest: {
      /** @description A saved domain of the resource. */
      hostname: string;
      /** @description Cloudflare token to use. Required when several tokens manage the zone of the hostname. */
      integration_token_uuid?: string;
      /** @description conflict.record_id from the 409 response of the create request. */
      record_id: string;
      /** @description conflict.current from the 409 response. The record is replaced only when it still has this value. */
      current: string;
      /** @description A public address of the server. Default: default_address of the DNS status. */
      address?: string;
    };
    DnsRecordConflict: {
      message?: string;
      conflict?: {
        record_id?: string;
        current?: string;
        proposed?: string;
      };
    };
    /** @description Integration token. The secret is never returned. */
    IntegrationToken: {
      uuid?: string;
      name?: string;
      /** @enum {string} */
      provider?: "cloudflare" | "doppler" | "infisical" | "vault";
      capabilities?: ("dns" | "tunnel" | "secrets")[];
      /** @description Cloudflare only. Create DNS records when a domain is added. */
      automatic_dns?: boolean;
      /** @description Cloudflare only. Create new records proxied (orange cloud). */
      proxied_dns?: boolean;
      /** @description Cloudflare only. */
      dns_zones_count?: number;
      /** @description Cloudflare only. */
      zones_synced_at?: string | null;
      created_at?: string;
      updated_at?: string;
    };
    /** @description The secret manager source of an application, service, or database. Routes start with the resource type (`applications`, `services`, `databases`), so tokens limited to some resources can use them. */
    SecretManagerSource: {
      linked?: boolean;
      integration_token_uuid?: string | null;
      /** @enum {string|null} */
      provider?: "doppler" | "infisical" | "vault" | null;
      /** @description Doppler: project, config. Infisical: project_id, environment, secret_path. Vault: mount, path. */
      settings?: Record<string, never> | null;
      available_tokens?: {
        uuid?: string;
        name?: string;
        provider?: string;
      }[];
    };
    SharedEnvironmentVariableCreateRequest: {
      key: string;
      value?: string | null;
      is_literal?: boolean;
      is_multiline?: boolean;
      /** @description If true, the saved value is hidden in the UI and API responses. A lock is permanent: false does not unlock a locked variable, but a new value can still replace the locked one. MCP never returns environment variable values. */
      is_shown_once?: boolean;
      comment?: string | null;
    };
    /** @description Send at least one field. */
    SharedEnvironmentVariableUpdateRequest: {
      key?: string;
      value?: string | null;
      is_literal?: boolean;
      is_multiline?: boolean;
      /** @description If true, the saved value is hidden in the UI and API responses. A lock is permanent: false does not unlock a locked variable, but a new value can still replace the locked one. MCP never returns environment variable values. */
      is_shown_once?: boolean;
      comment?: string | null;
    };
    VolumeBackupScheduleRequest: {
      /** @example 0 2 * * * */
      frequency: string;
      /** @default true */
      enabled: boolean;
      /** @default false */
      save_s3: boolean;
      /** @default false */
      disable_local_backup: boolean;
      /**
       * @description Stop the resource containers during the backup. Needs a token with the deploy permission.
       * @default false
       */
      stop_during_backup: boolean;
      /** @description Primary S3 storage UUID. Sent without s3_storage_uuids, it selects this storage as the only destination. */
      s3_storage_uuid?: string | null;
      /** @description UUIDs of every S3 storage the backup is uploaded to. When s3_storage_uuid is also sent, it must be in this list and becomes the primary destination; otherwise the first entry is the primary destination. save_s3 requires at least one destination. */
      s3_storage_uuids?: string[];
      /** @default 7 */
      retention_amount_locally: number;
      /** @default 0 */
      retention_days_locally: number;
      /**
       * Format: float
       * @default 0
       */
      retention_max_storage_locally: number;
      /** @default 7 */
      retention_amount_s3: number;
      /** @default 0 */
      retention_days_s3: number;
      /**
       * Format: float
       * @default 0
       */
      retention_max_storage_s3: number;
      /** @default 36000 */
      timeout: number;
      /**
       * @description Alert after this many days without an execution; 0 disables alerts
       * @default 0
       */
      missing_backup_notification_days: number;
    };
    VolumeBackupScheduleResponse: {
      uuid: string;
      message: string;
      storage_uuid: string;
      /** @enum {string} */
      storage_type: "persistent" | "directory";
      frequency: string;
      enabled: boolean;
      save_s3: boolean;
      disable_local_backup: boolean;
      stop_during_backup: boolean;
      /** @description Primary S3 destination. */
      s3_storage_uuid?: string | null;
      /** @description Every S3 destination, primary first. */
      s3_storage_uuids?: string[];
      retention_amount_locally: number;
      retention_days_locally: number;
      /** Format: float */
      retention_max_storage_locally: number;
      retention_amount_s3: number;
      retention_days_s3: number;
      /** Format: float */
      retention_max_storage_s3: number;
      timeout: number;
      missing_backup_notification_days: number;
    };
    /** @description Application model */
    Application: {
      /** @description The application identifier in the database. */
      id?: number;
      /** @description The application description. */
      description?: string | null;
      /** @description The repository project identifier. */
      repository_project_id?: number | null;
      /** @description The application UUID. */
      uuid?: string;
      /** @description The application name. */
      name?: string;
      /** @description The application domains. */
      fqdn?: string | null;
      /** @description The subset of the application domains served with an X-Robots-Tag: noindex, nofollow response header. */
      noindex_domains?: string[] | null;
      /** @description Configuration hash. */
      config_hash?: string;
      /** @description Git repository URL. */
      git_repository?: string;
      /** @description Git branch. */
      git_branch?: string;
      /** @description Git commit SHA. */
      git_commit_sha?: string;
      /** @description Git full URL. */
      git_full_url?: string | null;
      /** @description SSH host keys (known_hosts lines) of self-hosted Git hosts that git over SSH accepts. Saved on the first deployment. */
      git_ssh_known_hosts?: string | null;
      /** @description Username for HTTPS access to a private repository on a custom Git host. The password or token is never returned. */
      git_https_username?: string | null;
      /** @description Docker registry image name. */
      docker_registry_image_name?: string | null;
      /** @description Docker registry image tag. */
      docker_registry_image_tag?: string | null;
      /**
       * @description Build pack.
       * @enum {string}
       */
      build_pack?: "nixpacks" | "railpack" | "static" | "dockerfile" | "dockercompose";
      /** @description Static image used when static site is deployed. */
      static_image?: string;
      /** @description Install command. */
      install_command?: string;
      /** @description Build command. */
      build_command?: string;
      /** @description Start command. */
      start_command?: string;
      /** @description Ports exposes. */
      ports_exposes?: string;
      /** @description Ports mappings. */
      ports_mappings?: string | null;
      /** @description Network aliases for Docker container. */
      custom_network_aliases?: string | null;
      /** @description Base directory for all commands. */
      base_directory?: string;
      /** @description Publish directory. */
      publish_directory?: string;
      /** @description Health check enabled. */
      health_check_enabled?: boolean;
      /** @description Health check path. */
      health_check_path?: string;
      /** @description Health check port. */
      health_check_port?: string | null;
      /** @description Health check host. */
      health_check_host?: string | null;
      /** @description Health check method. */
      health_check_method?: string;
      /** @description Health check return code. */
      health_check_return_code?: number;
      /** @description Health check scheme. */
      health_check_scheme?: string;
      /** @description Health check response text. */
      health_check_response_text?: string | null;
      /** @description Health check interval in seconds. */
      health_check_interval?: number;
      /** @description Health check timeout in seconds. */
      health_check_timeout?: number;
      /** @description Health check retries count. */
      health_check_retries?: number;
      /** @description Health check start period in seconds. */
      health_check_start_period?: number;
      /**
       * @description Health check type: http or cmd.
       * @enum {string}
       */
      health_check_type?: "http" | "cmd";
      /** @description Health check command for CMD type. */
      health_check_command?: string | null;
      /** @description Memory limit. */
      limits_memory?: string;
      /** @description Memory swap limit. */
      limits_memory_swap?: string;
      /** @description Memory swappiness. */
      limits_memory_swappiness?: number;
      /** @description Memory reservation. */
      limits_memory_reservation?: string;
      /** @description CPU limit. */
      limits_cpus?: string;
      /** @description CPU set. */
      limits_cpuset?: string | null;
      /** @description CPU shares. */
      limits_cpu_shares?: number;
      /** @description Application status. */
      status?: string;
      /** @description Preview URL template. */
      preview_url_template?: string;
      /** @description Maximum container restart count before stopping. */
      max_restart_count?: number;
      /** @description Destination type. */
      destination_type?: string;
      /** @description Destination identifier. */
      destination_id?: number;
      /** @description Source identifier. */
      source_id?: number | null;
      /** @description Private key identifier. */
      private_key_id?: number | null;
      /** @description Environment identifier. */
      environment_id?: number;
      /** @description Dockerfile content. Used for dockerfile build pack. */
      dockerfile?: string | null;
      /** @description Dockerfile location. */
      dockerfile_location?: string;
      /** @description Custom labels. */
      custom_labels?: string | null;
      /** @description Dockerfile target build. */
      dockerfile_target_build?: string | null;
      /** @description Manual webhook secret for GitHub. */
      manual_webhook_secret_github?: string | null;
      /** @description Manual webhook secret for GitLab. */
      manual_webhook_secret_gitlab?: string | null;
      /** @description Manual webhook secret for Bitbucket. */
      manual_webhook_secret_bitbucket?: string | null;
      /** @description Manual webhook secret for Gitea. */
      manual_webhook_secret_gitea?: string | null;
      /** @description Docker compose location. */
      docker_compose_location?: string;
      /** @description Docker compose content. Used for docker compose build pack. */
      docker_compose?: string | null;
      /** @description Docker compose raw content. */
      docker_compose_raw?: string | null;
      /** @description Docker compose domains. */
      docker_compose_domains?: string | null;
      /** @description Docker compose custom start command. */
      docker_compose_custom_start_command?: string | null;
      /** @description Docker compose custom build command. */
      docker_compose_custom_build_command?: string | null;
      /** @description Swarm replicas. Only used for swarm deployments. */
      swarm_replicas?: number | null;
      /** @description Swarm placement constraints. Only used for swarm deployments. */
      swarm_placement_constraints?: string | null;
      /** @description Custom docker run options. */
      custom_docker_run_options?: string | null;
      /** @description Post deployment command. */
      post_deployment_command?: string | null;
      /** @description Post deployment command container. */
      post_deployment_command_container?: string | null;
      /** @description Pre deployment command. */
      pre_deployment_command?: string | null;
      /** @description Pre deployment command container. */
      pre_deployment_command_container?: string | null;
      /** @description Watch paths. */
      watch_paths?: string | null;
      /** @description Custom healthcheck found. */
      custom_healthcheck_found?: boolean;
      /**
       * @description How to set redirect with Traefik / Caddy. www<->non-www.
       * @enum {string|null}
       */
      redirect?: "www" | "non-www" | "both" | null;
      /**
       * Format: date-time
       * @description The date and time when the application was created.
       */
      created_at?: string;
      /**
       * Format: date-time
       * @description The date and time when the application was last updated.
       */
      updated_at?: string;
      /**
       * Format: date-time
       * @description The date and time when the application was deleted.
       */
      deleted_at?: string | null;
      /** @description How Coolify parse the compose file. */
      compose_parsing_version?: string;
      /** @description Custom Nginx configuration base64 encoded. */
      custom_nginx_configuration?: string | null;
      /** @description HTTP Basic Authentication enabled. */
      is_http_basic_auth_enabled?: boolean;
      /** @description Username for HTTP Basic Authentication */
      http_basic_auth_username?: string | null;
      /** @description Password for HTTP Basic Authentication */
      http_basic_auth_password?: string | null;
      /**
       * @description Hash algorithm for the HTTP Basic Authentication password. Argon2id needs the Caddy proxy, version 2.11 or newer.
       * @enum {string}
       */
      http_basic_auth_hash_algorithm?: "bcrypt" | "argon2id";
      /** @description Bcrypt cost for the HTTP Basic Authentication password. */
      http_basic_auth_bcrypt_cost?: number;
      /** @description Argon2id memory cost in KiB for the HTTP Basic Authentication password. */
      http_basic_auth_argon2id_memory_cost?: number;
      /** @description Argon2id time cost (iterations) for the HTTP Basic Authentication password. */
      http_basic_auth_argon2id_time_cost?: number;
      settings?: components["schemas"]["ApplicationSetting"];
    };
    /** @description Application deployment model */
    ApplicationDeploymentQueue: {
      id?: number;
      application_id?: string;
      deployment_uuid?: string;
      pull_request_id?: number;
      docker_registry_image_tag?: string | null;
      configuration_hash?: string | null;
      configuration_snapshot?: Record<string, never> | null;
      configuration_diff?: Record<string, never> | null;
      force_rebuild?: boolean;
      commit?: string;
      status?: string;
      is_webhook?: boolean;
      is_api?: boolean;
      is_mcp?: boolean;
      created_at?: string;
      updated_at?: string;
      logs?: string;
      current_process_id?: string;
      restart_only?: boolean;
      git_type?: string;
      server_id?: number;
      application_name?: string;
      server_name?: string;
      deployment_url?: string;
      destination_id?: string;
      only_this_server?: boolean;
      parent_deployment_uuid?: string | null;
      rollback?: boolean;
      commit_message?: string;
    };
    /** @description Application settings. */
    ApplicationSetting: {
      is_static?: boolean;
      is_git_submodules_enabled?: boolean;
      is_git_lfs_enabled?: boolean;
      is_auto_deploy_enabled?: boolean;
      is_force_https_enabled?: boolean;
      is_debug_enabled?: boolean;
      is_preview_deployments_enabled?: boolean;
      is_log_drain_enabled?: boolean;
      is_gpu_enabled?: boolean;
      gpu_driver?: string | null;
      gpu_count?: string | null;
      gpu_device_ids?: string | null;
      gpu_options?: string | null;
      is_include_timestamps?: boolean;
      is_swarm_only_worker_nodes?: boolean;
      is_raw_compose_deployment_enabled?: boolean;
      is_build_server_enabled?: boolean;
      is_consistent_container_name_enabled?: boolean;
      is_gzip_enabled?: boolean;
      /** @description Traefik certificate resolver override. Null uses the server setting, "none" uses no resolver. */
      traefik_certificate_resolver?: string | null;
      is_stripprefix_enabled?: boolean;
      /** @description Use permanent (301/308) instead of temporary (302/307) proxy redirects. */
      is_permanent_redirect_enabled?: boolean;
      connect_to_docker_network?: boolean;
      custom_internal_name?: string | null;
      custom_container_name_prefix?: string | null;
      is_container_label_escape_enabled?: boolean;
      is_env_sorting_enabled?: boolean;
      include_coolify_default_variables?: boolean;
      is_container_label_readonly_enabled?: boolean;
      is_preserve_repository_enabled?: boolean;
      disable_build_cache?: boolean;
      is_spa?: boolean;
      is_git_shallow_clone_enabled?: boolean;
      is_pr_deployments_public_enabled?: boolean;
      use_build_secrets?: boolean;
      /** @description Hide every environment variable value in logs. When false, only locked values are hidden. */
      redact_all_env_values_in_logs?: boolean;
      inject_build_args_to_dockerfile?: boolean;
      include_source_commit_in_build?: boolean;
      /** @description Add the containers of the destination network as build hosts (--add-host). Turn off to keep the build cache when resources on the network change. */
      include_network_hosts_in_build?: boolean;
      docker_images_to_keep?: number;
      stop_grace_period?: number | null;
      /** @description Seconds to wait after the new container is healthy before old containers stop during a rolling update. 0 turns the wait off. */
      rolling_update_drain_seconds?: number;
    };
    /** @description Environment model */
    Environment: {
      id?: number;
      name?: string;
      project_id?: number;
      created_at?: string;
      updated_at?: string;
      description?: string;
    };
    /** @description Environment Variable model */
    EnvironmentVariable: {
      id?: number;
      uuid?: string;
      resourceable_type?: string;
      resourceable_id?: number;
      is_literal?: boolean;
      is_multiline?: boolean;
      is_preview?: boolean;
      is_runtime?: boolean;
      is_buildtime?: boolean;
      is_shared?: boolean;
      /** @description If true, the saved value is hidden in the UI and API responses. A lock is permanent: false does not unlock a locked variable, but a new value can still replace the locked one. MCP never returns environment variable values. */
      is_shown_once?: boolean;
      key?: string;
      value?: string;
      real_value?: string;
      comment?: string | null;
      version?: string;
      created_at?: string;
      updated_at?: string;
    };
    /** @description Private Key model */
    PrivateKey: {
      id?: number;
      uuid?: string;
      name?: string;
      description?: string;
      /** Format: private-key */
      private_key?: string;
      /** @description The public key of the private key. */
      public_key?: string;
      /** @description The fingerprint of the private key. */
      fingerprint?: string;
      is_git_related?: boolean;
      team_id?: number;
      created_at?: string;
      updated_at?: string;
    };
    /** @description Project model */
    Project: {
      id?: number;
      uuid?: string;
      name?: string;
      description?: string;
    };
    /** @description Scheduled Task model */
    ScheduledTask: {
      /** @description The unique identifier of the scheduled task in the database. */
      id?: number;
      /** @description The unique identifier of the scheduled task. */
      uuid?: string;
      /** @description The flag to indicate if the scheduled task is enabled. */
      enabled?: boolean;
      /** @description The name of the scheduled task. */
      name?: string;
      /** @description The command to execute. */
      command?: string;
      /** @description The frequency of the scheduled task. */
      frequency?: string;
      /** @description The container where the command should be executed. */
      container?: string | null;
      /** @description The timeout of the scheduled task in seconds. */
      timeout?: number;
      /** @description Run the command with `sh -c` in the container. Set it to false for containers without a shell: the command is then split into arguments and run directly, without shell features such as variables, pipes, or redirects. */
      use_shell?: boolean;
      /** @description The number of failed runs since the last successful run. */
      consecutive_failures?: number;
      /**
       * Format: date-time
       * @description The date and time of the first failed run since the last successful run.
       */
      failing_since?: string | null;
      /** @description Why Coolify disabled the task automatically. It is cleared when the task is enabled again. */
      disabled_reason?: string | null;
      /**
       * Format: date-time
       * @description The date and time when the scheduled task was created.
       */
      created_at?: string;
      /**
       * Format: date-time
       * @description The date and time when the scheduled task was last updated.
       */
      updated_at?: string;
    };
    /** @description Scheduled Task Execution model */
    ScheduledTaskExecution: {
      /** @description The unique identifier of the execution. */
      uuid?: string;
      /**
       * @description The status of the execution.
       * @enum {string}
       */
      status?: "success" | "failed" | "running";
      /** @description The output message of the execution. */
      message?: string | null;
      /** @description The number of retries. */
      retry_count?: number;
      /** @description Duration in seconds. */
      duration?: number | null;
      /**
       * Format: date-time
       * @description When the execution started.
       */
      started_at?: string | null;
      /**
       * Format: date-time
       * @description When the execution finished.
       */
      finished_at?: string | null;
      /**
       * Format: date-time
       * @description When the record was created.
       */
      created_at?: string;
      /**
       * Format: date-time
       * @description When the record was last updated.
       */
      updated_at?: string;
    };
    /** @description Server model */
    Server: {
      /** @description The server ID. */
      id?: number;
      /** @description The server UUID. */
      uuid?: string;
      /** @description The server name. */
      name?: string;
      /** @description The server description. */
      description?: string;
      /** @description The IP address. */
      ip?: string;
      /** @description The user. */
      user?: string;
      /** @description The port number. */
      port?: number;
      /** @description The proxy configuration. */
      proxy?: Record<string, never>;
      /**
       * @description The proxy type.
       * @enum {string}
       */
      proxy_type?: "traefik" | "caddy" | "none";
      /** @description The flag to indicate if the high disk usage notification has been sent. */
      high_disk_usage_notification_sent?: boolean;
      /** @description The flag to indicate if the unreachable notification has been sent. */
      unreachable_notification_sent?: boolean;
      /** @description The unreachable count for your server. */
      unreachable_count?: number;
      /** @description The validation logs. */
      validation_logs?: string;
      /** @description The flag to indicate if the log drain notification has been sent. */
      log_drain_notification_sent?: boolean;
      /** @description The swarm cluster configuration. */
      swarm_cluster?: string;
      settings?: components["schemas"]["ServerSetting"];
    };
    /** @description Server Settings model */
    ServerSetting: {
      id?: number;
      concurrent_builds?: number;
      deployment_queue_limit?: number;
      backup_compression_cpu_percentage?: number;
      dynamic_timeout?: number;
      force_disabled?: boolean;
      force_server_cleanup?: boolean;
      /** @enum {string} */
      server_role?: "deployment" | "build" | "both";
      /**
       * @deprecated
       * @description Deprecated: use server_role instead. true when server_role is build.
       */
      readonly is_build_server?: boolean;
      is_cloudflare_tunnel?: boolean;
      is_jump_server?: boolean;
      is_logdrain_axiom_enabled?: boolean;
      is_logdrain_cloudwatch_enabled?: boolean;
      is_logdrain_custom_enabled?: boolean;
      is_logdrain_newrelic_enabled?: boolean;
      is_metrics_enabled?: boolean;
      is_traffic_analytics_enabled?: boolean;
      traffic_topn?: number;
      traffic_sample_threshold?: number;
      traffic_retention_1h_days?: number;
      traffic_retention_1d_days?: number;
      is_geoip_enabled?: boolean;
      geoip_refresh_days?: number;
      /** @enum {string} */
      traffic_ip_mode?: "full" | "anonymized" | "off";
      /** @description Traefik certificate resolver for generated HTTPS routers. Null when the proxy uses its own certificates. */
      traefik_certificate_resolver?: string | null;
      /** @description Public IPv4 address that DNS records of resources on this server point to. Null uses the server IP. */
      public_ipv4?: string | null;
      /** @description Public IPv6 address that DNS records of resources on this server point to. Null uses the server IP. */
      public_ipv6?: string | null;
      is_reachable?: boolean;
      /** @description Pinned SSH host key(s) of the server, one "type base64" line per key. */
      ssh_host_key?: string | null;
      /** @enum {string|null} */
      ssh_host_key_source?: "tofu" | "upgrade" | "transfer" | "manual" | null;
      /** Format: date-time */
      ssh_host_key_trusted_at?: string | null;
      /** @description Host key that the server sent when it did not match the pinned key. */
      ssh_host_key_pending?: string | null;
      is_ssh_host_key_check_disabled?: boolean;
      /** @description Refuse a changed host key on this server, also when the instance only warns. */
      is_ssh_host_key_check_enforced?: boolean;
      /** @description SHA256 fingerprints of the pinned host keys, as `ssh-keygen -lf` shows them. */
      readonly ssh_host_key_fingerprints?: string[];
      /** @description SHA256 fingerprints of the host key that did not match. */
      readonly ssh_host_key_pending_fingerprints?: string[];
      is_sentinel_enabled?: boolean;
      is_swarm_manager?: boolean;
      is_swarm_worker?: boolean;
      is_terminal_enabled?: boolean;
      is_usable?: boolean;
      logdrain_axiom_api_key?: string;
      logdrain_axiom_dataset_name?: string;
      /** @description Base domain of the Axiom edge deployment, for example us-east-1.aws.edge.axiom.co or eu-central-1.aws.edge.axiom.co. */
      logdrain_axiom_domain?: string;
      logdrain_cloudwatch_region?: string;
      logdrain_cloudwatch_group?: string;
      logdrain_cloudwatch_stream_prefix?: string;
      logdrain_custom_config?: string;
      logdrain_custom_config_parser?: string;
      logdrain_newrelic_base_uri?: string;
      logdrain_newrelic_license_key?: string;
      sentinel_metrics_history_days?: number;
      sentinel_metrics_refresh_rate_seconds?: number;
      sentinel_token?: string;
      docker_cleanup_frequency?: string;
      docker_cleanup_threshold?: number;
      server_id?: number;
      wildcard_domain?: string;
      created_at?: string;
      updated_at?: string;
      /** @description The flag to indicate if the unused volumes should be deleted. */
      delete_unused_volumes?: boolean;
      /** @description The flag to indicate if the unused networks should be deleted. */
      delete_unused_networks?: boolean;
      /** @description SSH connection timeout in seconds. */
      connection_timeout?: number;
      /** @description Detected Docker Engine version on the server. */
      docker_version?: string | null;
      /** @description When Docker Engine version was last detected. */
      docker_version_checked_at?: string | null;
      /** @description Detected Docker Compose plugin version on the server. */
      compose_version?: string | null;
      /** @description When Docker Compose version was last detected. */
      compose_version_checked_at?: string | null;
    };
    /** @description Service model */
    Service: {
      /** @description The unique identifier of the service. Only used for database identification. */
      id?: number;
      /** @description The unique identifier of the service. */
      uuid?: string;
      /** @description The name of the service. */
      name?: string;
      /** @description The unique identifier of the environment where the service is attached to. */
      environment_id?: number;
      /** @description The unique identifier of the server where the service is running. */
      server_id?: number;
      /** @description The description of the service. */
      description?: string;
      /** @description The raw docker-compose.yml file of the service. */
      docker_compose_raw?: string;
      /** @description The docker-compose.yml file that is parsed and modified by Coolify. */
      docker_compose?: string;
      /** @description Destination type. */
      destination_type?: string;
      /** @description The unique identifier of the destination where the service is running. */
      destination_id?: number;
      /** @description The flag to connect the service to the predefined Docker network. */
      connect_to_docker_network?: boolean;
      /** @description The flag to enable the container label escape. */
      is_container_label_escape_enabled?: boolean;
      /** @description Hide every environment variable value in logs. When false, only locked values are hidden. */
      redact_all_env_values_in_logs?: boolean;
      /** @description The flag to enable the container label readonly. */
      is_container_label_readonly_enabled?: boolean;
      /** @description The hash of the service configuration. */
      config_hash?: string;
      /** @description The type of the service. */
      service_type?: string;
      /** @description The date and time when the service was created. */
      created_at?: string;
      /** @description The date and time when the service was last updated. */
      updated_at?: string;
      /** @description The date and time when the service was deleted. */
      deleted_at?: string;
    };
    /** @description A Docker network destination attached to a server. */
    Destination: {
      uuid?: string;
      name?: string;
      network?: string;
      /** @enum {string} */
      type?: "standalone" | "swarm";
      server_uuid?: string;
      /** Format: date-time */
      created_at?: string;
      /** Format: date-time */
      updated_at?: string;
    };
    /** @description Tag model */
    Tag: {
      uuid?: string;
      name?: string;
      created_at?: string;
      updated_at?: string;
    };
    /** @description Team model */
    Team: {
      /** @description The unique identifier of the team. */
      id?: number;
      /** @description The name of the team. */
      name?: string;
      /** @description The description of the team. */
      description?: string;
      /** @description Whether the team is personal or not. */
      personal_team?: boolean;
      /** @description The date and time the team was created. */
      created_at?: string;
      /** @description The date and time the team was last updated. */
      updated_at?: string;
      /** @description Whether to show the boarding screen or not. */
      show_boarding?: boolean;
      /** @description The custom server limit. */
      custom_server_limit?: string;
      /** @description Whether deployments can fall back to the deployment server when no usable dedicated build server is available. */
      is_build_server_fallback_enabled?: boolean;
      /** @description Whether image scanning is turned on for servers added to the team from now on. */
      scan_images_on_new_servers?: boolean;
      /** @description The members of the team. */
      members?: components["schemas"]["User"][];
    };
    /** @description User model */
    User: {
      /** @description The user identifier in the database. */
      id?: number;
      /** @description The user name. */
      name?: string;
      /** @description The user email. */
      email?: string;
      /** @description The date when the user email was verified. */
      email_verified_at?: string;
      /** @description The date when the user was created. */
      created_at?: string;
      /** @description The date when the user was updated. */
      updated_at?: string;
      /** @description The date when the user two factor was confirmed. */
      two_factor_confirmed_at?: string;
      /** @description The flag to force the user to reset the password. */
      force_password_reset?: boolean;
      /** @description The flag to receive marketing emails. */
      marketing_emails?: boolean;
    };
  };
  responses: {
    /** @description Invalid token. */
    400: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        "application/json": {
          /** @example Invalid token. */
          message?: string;
        };
      };
    };
    /** @description Unauthenticated. */
    401: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        "application/json": {
          /** @example Unauthenticated. */
          message?: string;
        };
      };
    };
    /** @description Resource not found. */
    404: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        "application/json": {
          /** @example Resource not found. */
          message?: string;
        };
      };
    };
    /** @description Validation error. */
    422: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        "application/json": {
          /** @example Validation error. */
          message?: string;
          /**
           * @example {
           *       "name": [
           *         "The name field is required."
           *       ],
           *       "api_url": [
           *         "The api url field is required.",
           *         "The api url format is invalid."
           *       ]
           *     }
           */
          errors?: {
            [key: string]: string[];
          };
        };
      };
    };
    /** @description Rate limit exceeded. */
    429: {
      headers: {
        /** @description Number of seconds to wait before retrying. */
        "Retry-After"?: number;
        [name: string]: unknown;
      };
      content: {
        "application/json": {
          /** @example Rate limit exceeded. Please try again later. */
          message?: string;
        };
      };
    };
    /** @description The cloud provider API rejected the request. */
    502: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        "application/json": {
          /** @example Failed to create Hetzner server. The Hetzner API token does not have permission for this request. Use a token with read and write access. */
          message?: string;
          /**
           * @description The HTTP status from the cloud provider API.
           * @example 403
           */
          provider_status?: number;
          /**
           * @description The error code from the cloud provider API, if it has one.
           * @example forbidden
           */
          provider_error_code?: string | null;
        };
      };
    };
  };
  parameters: {
    /** @description Comma-separated finding states: fixed, no_fix, ignored. All when not sent. */
    VulnerabilityState: string;
    /** @description Comma-separated severities: critical, high, medium, low, unknown. */
    VulnerabilitySeverity: string;
    /** @description Only the findings of this scanned image ref. */
    VulnerabilityImage: string;
    /** @description Text in the vulnerability ID, an alias, the package, or the version. */
    VulnerabilitySearch: string;
    VulnerabilityPage: number;
    VulnerabilityPerPage: number;
  };
  requestBodies: never;
  headers: never;
  pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
  "deploy-by-tag-or-uuid": {
    parameters: {
      query?: {
        /** @description Tag name(s). Comma separated list is also accepted. */
        tag?: string;
        /** @description Resource UUID(s). Comma separated list is also accepted. */
        uuid?: string;
        /** @description Force rebuild (without cache) */
        force?: boolean;
        /** @description Pull Request Id for deploying specific PR builds. Cannot be used with tag parameter. */
        pr?: number;
        /** @description Preview deployment identifier. Alias of pr. */
        pull_request_id?: number;
        /** @description Docker image tag for Docker Image preview deployments. Requires pull_request_id. Opening a preview or changing its tag also needs the write permission. */
        docker_tag?: string;
        /** @description Cancel the older webhook, API, and MCP deployments of the same application, pull request, and server. `queued` cancels the ones that wait in the queue. `building` also stops the ones that are still building; a deployment that already started to replace containers always finishes. Manual, restart, and rollback deployments are never cancelled. Default: `none`. */
        cancel_previous?: "none" | "queued" | "building";
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Get deployment(s) UUID's */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": {
            deployments?: {
              message?: string;
              resource_uuid?: string;
              deployment_uuid?: string;
            }[];
          };
        };
      };
      400: components["responses"]["400"];
      401: components["responses"]["401"];
    };
  };
  "get-deployment-by-uuid": {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description Deployment UUID */
        uuid: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Get deployment by UUID. */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ApplicationDeploymentQueue"];
        };
      };
      400: components["responses"]["400"];
      401: components["responses"]["401"];
      404: components["responses"]["404"];
    };
  };
}
