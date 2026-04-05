import { Injectable } from '@nestjs/common';
import {
  ARTICLE_URL_ALLOWED_PROTOCOLS,
  ARTICLE_URL_DEFAULT_PORTS,
  ARTICLE_URL_PATHS,
  ARTICLE_URL_TRACKING_QUERY_PARAMETER_NAMES,
  ARTICLE_URL_TRACKING_QUERY_PARAMETER_PREFIXES,
} from '../../articles.constants';
import type { ArticleUrlCanonicalizerContract } from '../contracts/article-url-canonicalizer.contract';

@Injectable()
export class ArticleUrlCanonicalizer implements ArticleUrlCanonicalizerContract {
  canonicalize(url: string | null | undefined): string | null {
    if (!url) {
      return null;
    }

    const trimmedUrl = url.trim();

    if (trimmedUrl.length === 0) {
      return null;
    }

    let parsedUrl: URL;

    try {
      parsedUrl = new URL(trimmedUrl);
    } catch {
      return null;
    }

    if (!this.isAllowedProtocol(parsedUrl.protocol)) {
      return null;
    }

    parsedUrl.protocol = parsedUrl.protocol.toLowerCase();
    parsedUrl.hostname = parsedUrl.hostname.toLowerCase();
    parsedUrl.hash = '';

    if (this.isDefaultPort(parsedUrl.protocol, parsedUrl.port)) {
      parsedUrl.port = '';
    }

    parsedUrl.pathname = this.normalizePathname(parsedUrl.pathname);
    parsedUrl.search = this.buildNormalizedSearch(parsedUrl.searchParams);

    return parsedUrl.toString();
  }

  private isAllowedProtocol(protocol: string): boolean {
    return Object.values(ARTICLE_URL_ALLOWED_PROTOCOLS).includes(
      protocol as (typeof ARTICLE_URL_ALLOWED_PROTOCOLS)[keyof typeof ARTICLE_URL_ALLOWED_PROTOCOLS],
    );
  }

  private isDefaultPort(protocol: string, port: string): boolean {
    if (protocol === ARTICLE_URL_ALLOWED_PROTOCOLS.HTTP) {
      return port === ARTICLE_URL_DEFAULT_PORTS.HTTP;
    }

    if (protocol === ARTICLE_URL_ALLOWED_PROTOCOLS.HTTPS) {
      return port === ARTICLE_URL_DEFAULT_PORTS.HTTPS;
    }

    return false;
  }

  private normalizePathname(pathname: string): string {
    if (!pathname || pathname === ARTICLE_URL_PATHS.ROOT) {
      return ARTICLE_URL_PATHS.ROOT;
    }

    const trimmedPathname = pathname.replace(/\/+$/g, '');

    return trimmedPathname.length > 0
      ? trimmedPathname
      : ARTICLE_URL_PATHS.ROOT;
  }

  private buildNormalizedSearch(searchParams: URLSearchParams): string {
    const normalizedEntries = Array.from(searchParams.entries())
      .filter(([parameterName]) => !this.isTrackingParameter(parameterName))
      .sort(([leftName, leftValue], [rightName, rightValue]) => {
        if (leftName === rightName) {
          return leftValue.localeCompare(rightValue);
        }

        return leftName.localeCompare(rightName);
      });

    if (normalizedEntries.length === 0) {
      return '';
    }

    const normalizedSearchParams = new URLSearchParams();

    normalizedEntries.forEach(([parameterName, parameterValue]) => {
      normalizedSearchParams.append(parameterName, parameterValue);
    });

    return `?${normalizedSearchParams.toString()}`;
  }

  private isTrackingParameter(parameterName: string): boolean {
    const normalizedParameterName = parameterName.toLowerCase();

    return (
      ARTICLE_URL_TRACKING_QUERY_PARAMETER_NAMES.some(
        (trackingParameterName) =>
          trackingParameterName === normalizedParameterName,
      ) ||
      ARTICLE_URL_TRACKING_QUERY_PARAMETER_PREFIXES.some((parameterPrefix) =>
        normalizedParameterName.startsWith(parameterPrefix),
      )
    );
  }
}
