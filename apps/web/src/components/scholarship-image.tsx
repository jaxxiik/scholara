import Image from 'next/image';
import { countryName, type Scholarship } from '@scholara/shared';
export function ScholarshipImage({
  item,
  detail = false,
}: {
  item: Pick<Scholarship, 'bannerImageUrl' | 'title' | 'hostCountry'>;
  detail?: boolean;
}) {
  if (item.bannerImageUrl)
    return (
      <Image
        className={detail ? 'detail-banner' : 'card-thumbnail'}
        src={item.bannerImageUrl}
        alt={item.title + ' — scholarship image'}
        width={detail ? 1200 : 400}
        height={detail ? 400 : 160}
        sizes={
          detail
            ? '(max-width: 900px) 100vw, 852px'
            : '(max-width: 700px) 100vw, 350px'
        }
        loading={detail ? 'eager' : 'lazy'}
        fetchPriority={detail ? 'high' : undefined}
      />
    );
  return (
    <figure
      className={
        'scholarship-illustration ' + (detail ? 'detail-illustration' : '')
      }
      aria-label={'Listing illustration: ' + item.title}
    >
      <svg aria-hidden="true" viewBox="0 0 120 80" width="100" height="70">
        <path d="M8 30 60 6l52 24v7H8Z" fill="#B8F36A" />
        <path
          d="M18 42h10v24H18zm25 0h10v24H43zm24 0h10v24H67zm25 0h10v24H92zM8 70h104v6H8z"
          fill="#fff"
        />
      </svg>
      <div>
        <span>
          {item.hostCountry
            ? countryName(item.hostCountry)
            : 'Country not specified'}
        </span>
        <strong>{item.title}</strong>
        <small>Illustration · source photo not provided</small>
      </div>
    </figure>
  );
}
