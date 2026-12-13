import Link from "@/components/link"
import {
    BookOpen,
    Calendar,
    Clock,
    List,
    PenLine,
    Star,
    User,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { formatDistanceToNow } from "date-fns"
import { vi } from "date-fns/locale"
import { ChaptersList } from "@/components/chapters-list"
import { HashTarget } from "@/components/hash-target"
import { ShareButton } from "@/components/share-button"
import { Metadata } from "next"
import { api } from "@/lib/api"
import { NotFound } from "@/components/not-found"

export async function generateMetadata({
    params
}: {
    params: { slug: string }
}): Promise<Metadata> {
    const { slug } = await params
    const story = await api.book.getBySlug(slug)
    return { title: story?.name || "Truyện" }
}

interface Props {
    params: {
        slug: string
    }
}

export default async function StoryPage({ params }: Props) {
    const slug = (await params).slug
    const story = await api.book.getBySlug(slug)
    if (!story) {
        return <NotFound message="Truyện không tồn tại" />
    }

    const genre = story.genres?.[0]
    const rating = Number(story.average_rating)
    const synopsis = story.synopsis?.split('\n').filter((line) => line.trim())

    return (
      <div className="container mx-auto px-4 py-6">
        <div className="mb-8 grid grid-cols-[7rem_1fr] gap-x-4 gap-y-6 md:grid-cols-[12rem_1fr] md:gap-x-6">
          <img
            src={story.poster[300] || '/placeholder.svg'}
            alt={story.name}
            className="aspect-[3/4] w-full rounded-lg object-cover shadow-md md:row-span-2"
          />

          <div className="min-w-0">
            <h1 className="mb-1 text-2xl font-bold md:mb-2 md:text-3xl">
              {story.name}
            </h1>
            <p className="mb-3 text-muted-foreground md:mb-4">
              Tác giả: {story.author?.name}
            </p>

            <div className="grid gap-2 text-sm sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
              <div className="flex items-center">
                <BookOpen className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                <span>{story.chapter_count} chương</span>
              </div>
              <div className="flex items-center">
                <PenLine className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                <span>{story.status?.name}</span>
              </div>
              {genre && (
                <div className="flex items-center">
                  <List className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                  <Link
                    href={`/category/${genre.slug}`}
                    className="hover:text-primary hover:underline"
                  >
                    {genre.name}
                  </Link>
                </div>
              )}
              <div className="flex items-center">
                <Clock className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                <span>
                  Cập nhật{' '}
                  {formatDistanceToNow(new Date(story.new_chap_at), {
                    addSuffix: true,
                    locale: vi,
                  })}
                </span>
              </div>
              {/* Zero means nobody has counted or rated yet, which says nothing to a reader. */}
              {rating > 0 && (
                <div className="flex items-center">
                  <Star className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                  <span>
                    {rating.toFixed(1)} ({story.review_count} đánh giá)
                  </span>
                </div>
              )}
              {story.view_count > 0 && (
                <div className="flex items-center">
                  <User className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                  <span>{story.view_count} lượt đọc</span>
                </div>
              )}
              {story.chapter_per_week > 0 && (
                <div className="flex items-center">
                  <Calendar className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                  <span>{story.chapter_per_week} chương/tuần</span>
                </div>
              )}
            </div>
          </div>

          <div className="col-span-2 min-w-0 md:col-span-1 md:col-start-2">
            <div className="mb-6 flex flex-wrap gap-3">
              {story.chapter_count > 0 && (
                <>
                  <Button asChild>
                    <Link href={`/truyen/${story.slug}/chuong/1`}>
                      Đọc từ đầu
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link
                      href={`/truyen/${story.slug}/chuong/${story.chapter_count}`}
                    >
                      Chương mới nhất
                    </Link>
                  </Button>
                </>
              )}
              <ShareButton title={story.name} />
            </div>

            {synopsis?.length > 0 && (
              <div className="max-w-3xl space-y-2">
                <h2 className="font-semibold">Giới thiệu</h2>
                {synopsis.map((line, index) => (
                  <p key={index}>{line}</p>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Chapter pages link here. The height lets the page scroll this far before the list
            has loaded, and the margin keeps the heading below the sticky header. */}
        <HashTarget
          id="danh-sach-chuong"
          className="min-h-[60vh] scroll-mt-40"
        >
          <h2 className="mb-4 flex items-center text-xl font-semibold">
            <List className="mr-2 h-5 w-5 text-primary" />
            Danh sách chương
          </h2>
          <ChaptersList story={story} />
        </HashTarget>
      </div>
    )
}
