import { useRouter } from 'expo-router';
import { useBookmarks } from '../../src/bookmarks';
import { useSession } from '../../src/session';
import { Action, Card, Copy, Loading, Page, ScreenIntro } from '../../src/ui';

export default function Profile() {
  const router = useRouter();
  const { session, signOut, restoring, restoreError, retryRestore } = useSession();
  const { ids, status } = useBookmarks();
  return <Page>
    <ScreenIntro title="Profil" />
    <Card title={session ? session.fullName || 'Akun demo' : 'Masuk ke NusaJejak'}>
      {restoring || restoreError ? <Loading error={restoreError} retry={retryRestore} /> : null}
      {!restoring ? <>
        <Copy>{session ? session.email : 'Masuk atau buat akun untuk mendaftar kegiatan budaya.'}</Copy>
        <Action label={session ? 'Keluar' : 'Masuk'} onPress={() => session ? signOut() : router.push('/login')} />
        {!session ? <Action label="Daftar" variant="link" onPress={() => router.push('/register')} /> : null}
      </> : null}
    </Card>
    <Card title="Destinasi tersimpan">
      <Copy>{status === 'ready' ? `${ids.length} destinasi tersimpan di perangkat ini.`
        : status === 'loading' ? 'Memuat destinasi tersimpan…' : 'Penyimpanan lokal tidak tersedia.'}</Copy>
      <Action label="Lihat destinasi tersimpan" variant="secondary" disabled={status !== 'ready'}
        onPress={() => router.navigate({ pathname: '/explore', params: { saved: '1', category: '', province: '' } })} />
    </Card>
  </Page>;
}
