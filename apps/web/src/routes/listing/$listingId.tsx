import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchListingById,
  submitOffer,
  startOrGetConversation,
  sendChatMessage,
  revealConversationPhone,
} from '@/lib/api';
import { ValuationBadge } from '@/components/ValuationBadge';
import { ListingLocationMap } from '@/components/ListingLocationMap';
import { InfoTooltip } from '@/components/ui/info-tooltip';
import { usePreferences } from '@/hooks/usePreferences';
import { useFavorites } from '@/hooks/useFavorites';
import {
  KERALA_TERM_TOOLTIPS,
  LAND_DOCUMENT_FIELDS,
  formatDeedOriginLabel,
  formatDocAvailability,
  formatLandUseLabel,
} from '@/lib/land-terms';
import {
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Building2,
  Star,
  AlertTriangle,
  MessageSquare,
  PhoneCall,
  Send,
  Gavel,
  FileCheck,
  FileText,
  Heart,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export const Route = createFileRoute('/listing/$listingId')({
  component: ListingDetailPage,
});

function ListingDetailPage() {
  const { listingId } = Route.useParams();
  const queryClient = useQueryClient();
  const { formatPrice } = usePreferences();
  const { isFavorited, toggle } = useFavorites();
  const saved = isFavorited(listingId);

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [offerAmount, setOfferAmount] = useState('');
  const [offerError, setOfferError] = useState<string | null>(null);
  const [offerSuccess, setOfferSuccess] = useState<string | null>(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [conversation, setConversation] = useState<any>(null);
  const [messageInput, setMessageInput] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);

  const { data: listing, isLoading, error } = useQuery({
    queryKey: ['listing', listingId],
    queryFn: () => fetchListingById(listingId),
  });

  const offerMutation = useMutation({
    mutationFn: (payload: { amount: number; purchaseOptionId?: string | null }) =>
      submitOffer(listingId, payload),
    onSuccess: () => {
      setOfferError(null);
      setOfferSuccess('Your offer has been submitted to the owner.');
      setOfferAmount('');
      queryClient.invalidateQueries({ queryKey: ['listing', listingId] });
    },
    onError: (err: Error) => {
      setOfferSuccess(null);
      setOfferError(err.message);
    },
  });

  const openChatMutation = useMutation({
    mutationFn: () => startOrGetConversation(listingId),
    onSuccess: (convo) => {
      setConversation(convo);
      setChatOpen(true);
      setChatError(null);
    },
    onError: (err: Error) => setChatError(err.message),
  });

  const sendMessageMutation = useMutation({
    mutationFn: ({ convoId, body }: { convoId: string; body: string }) =>
      sendChatMessage(convoId, body),
    onSuccess: (msg) => {
      setConversation((prev: any) =>
        prev ? { ...prev, messages: [...(prev.messages || []), msg] } : prev
      );
      setMessageInput('');
      setChatError(null);
    },
    onError: (err: Error) => setChatError(err.message),
  });

  const revealPhoneMutation = useMutation({
    mutationFn: (convoId: string) => revealConversationPhone(convoId),
    onSuccess: (res) => {
      setConversation((prev: any) =>
        prev
          ? { ...prev, phoneRevealed: res.phoneRevealed, sellerPhone: res.sellerPhone }
          : prev
      );
    },
  });

  if (isLoading) {
    return (
      <div className="container py-8 max-w-6xl mx-auto space-y-6">
        <div className="h-8 w-40 bg-muted rounded-full animate-pulse" />
        <div className="h-96 bg-muted rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="container py-16 max-w-2xl mx-auto text-center space-y-4">
        <h1 className="text-2xl font-bold">Property listing not found</h1>
        <p className="text-sm text-muted-foreground">
          This listing may have been removed or is no longer active.
        </p>
        <Button asChild className="rounded-full">
          <Link to="/land">Back to Land Map</Link>
        </Button>
      </div>
    );
  }

  const isPlot = listing.category === 'LAND_PLOTS';
  const isRent = listing.propertyMeta?.priceType === 'RENT';
  const m = listing.propertyMeta;
  const activeOption =
    listing.purchaseOptions.find((o) => o.id === selectedOptionId) ||
    listing.purchaseOptions.find((o) => o.isDefault) ||
    null;
  const displayPrice = activeOption ? activeOption.price : listing.price;
  const coverUrl =
    listing.images?.[0]?.url ||
    'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80';

  const specs: { label: string; value: string; tooltip?: string }[] = isPlot
    ? [
        m?.plotArea && m?.plotUnit
          ? { label: 'Plot Area', value: `${m.plotArea} ${m.plotUnit}` }
          : m?.areaSqFt
          ? { label: 'Plot Area', value: `${m.areaSqFt.toLocaleString('en-IN')} Sq. Ft.` }
          : null,
        m?.pricePerSqFt
          ? { label: 'Price / Sq. Ft.', value: `₹${m.pricePerSqFt.toLocaleString('en-IN')} / sq.ft` }
          : null,
        { label: 'Land Use (Seller-declared)', value: formatLandUseLabel(m?.landUseType) },
        { label: 'Survey Number', value: m?.surveyNumber || 'Not stated' },
        {
          label: 'Deed Origin',
          value: formatDeedOriginLabel(m?.deedOrigin),
          tooltip:
            m?.deedOrigin === 'PATTAYAM_GOVT_ASSIGNMENT'
              ? (KERALA_TERM_TOOLTIPS.pattayam as string)
              : undefined,
        },
        m?.titleStatus
          ? { label: 'Seller says (Title)', value: m.titleStatus }
          : null,
        m?.facing ? { label: 'Facing', value: `${m.facing} Facing` } : null,
        m?.dimensions ? { label: 'Dimensions', value: m.dimensions } : null,
        m?.roadWidthFt ? { label: 'Approach Road', value: `${m.roadWidthFt} ft` } : null,
        { label: 'Boundary Wall', value: m?.boundaryWall ? 'Built & Demarcated' : 'Open Plot' },
      ].filter((s): s is { label: string; value: string; tooltip?: string } => Boolean(s))
    : [
        m?.bhk ? { label: 'Configuration', value: `${m.bhk} BHK` } : null,
        m?.builtUpAreaSqFt
          ? { label: 'Built-up Area', value: `${m.builtUpAreaSqFt.toLocaleString('en-IN')} Sq. Ft.` }
          : null,
        m?.carpetAreaSqFt
          ? { label: 'Carpet Area', value: `${m.carpetAreaSqFt.toLocaleString('en-IN')} Sq. Ft.` }
          : null,
        m?.furnishing ? { label: 'Furnishing', value: m.furnishing } : null,
        m?.bathrooms ? { label: 'Bathrooms', value: `${m.bathrooms}` } : null,
        m?.floorNo !== null && m?.floorNo !== undefined
          ? {
              label: 'Floor',
              value: m.totalFloors ? `${m.floorNo} of ${m.totalFloors}` : `${m.floorNo}`,
            }
          : null,
        { label: 'Car Parking', value: m?.carParking ? 'Covered Parking' : 'No Dedicated Parking' },
        isRent && m?.securityDeposit
          ? { label: 'Security Deposit', value: formatPrice(m.securityDeposit, true) }
          : m?.titleStatus
          ? { label: 'Title Status', value: m.titleStatus }
          : null,
      ].filter((s): s is { label: string; value: string } => Boolean(s));

  return (
    <div className="container py-6 max-w-6xl mx-auto space-y-8">
      {/* Back Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          to={isPlot ? '/land' : isRent ? '/homes/rent' : '/homes/buy'}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={16} />
          Back to {isPlot ? 'Land & Plots Map' : isRent ? 'Homes for Rent' : 'Homes for Sale'}
        </Link>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={saved ? 'default' : 'outline'}
            size="sm"
            onClick={() => toggle(listingId)}
            className={`rounded-full text-xs gap-1.5 ${
              saved ? 'bg-rose-500 hover:bg-rose-600 text-white border-rose-500' : ''
            }`}
          >
            <Heart size={14} className={saved ? 'fill-current' : ''} />
            {saved ? 'Saved' : 'Save'}
          </Button>
          <Badge variant="outline" className="rounded-full text-xs">
            {listing.subcategory}
          </Badge>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Photo, Title, Specs, Description, Map */}
        <div className="lg:col-span-2 space-y-8">
          <div className="relative aspect-[16/10] rounded-3xl overflow-hidden border border-border bg-muted shadow-sm">
            <img src={coverUrl} alt={listing.title} className="w-full h-full object-cover" />
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <ValuationBadge status={listing.valuation} />
              {m?.titleStatus && (
                <Badge className="bg-black/80 text-white border-0 rounded-full text-xs gap-1">
                  {isPlot ? (
                    <>
                      <FileText size={12} className="text-sky-300" />
                      <span>Seller says: {m.titleStatus}</span>
                    </>
                  ) : (
                    <>
                      <FileCheck size={12} className="text-emerald-400" />
                      <span>{m.titleStatus}</span>
                    </>
                  )}
                </Badge>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {listing.title}
            </h1>
            <p className="text-sm text-muted-foreground">{listing.locationName}</p>
          </div>

          {/* Specs Grid */}
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-foreground">
              {isPlot ? 'Plot & Land Details (Seller-Declared)' : 'Property Specifications'}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {specs.map((spec) => (
                <div
                  key={spec.label}
                  className="p-3.5 rounded-2xl bg-card border border-border/80 space-y-1"
                >
                  <span className="text-[11px] font-medium text-muted-foreground inline-flex items-center gap-1">
                    <span>{spec.label}</span>
                    {spec.tooltip && <InfoTooltip text={spec.tooltip} label={spec.label} />}
                  </span>
                  <span className="text-sm font-bold text-foreground block">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Documents Declared by Seller (Land only) */}
          {isPlot && (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <FileText size={18} className="text-accent" />
                  Documents declared by seller
                </h2>
                <span className="text-xs text-muted-foreground">Self-reported by seller</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {LAND_DOCUMENT_FIELDS.map((doc) => {
                  const status = m?.[doc.key] ?? 'NOT_STATED';
                  const statusLabel = formatDocAvailability(status);
                  return (
                    <div
                      key={doc.key}
                      className="px-4 py-3 rounded-2xl bg-card border border-border/80 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
                        <span>{doc.label}</span>
                        <InfoTooltip text={doc.tooltip} label={`What is ${doc.label}?`} />
                      </span>
                      <Badge
                        variant="outline"
                        className={`rounded-full text-[11px] font-semibold ${
                          status === 'YES'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                            : status === 'NO'
                            ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/40'
                            : 'bg-muted text-muted-foreground border-border'
                        }`}
                      >
                        {statusLabel}
                      </Badge>
                    </div>
                  );
                })}
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-500/12 border border-amber-500/40 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
                <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  Khajiit does not verify titles or documents. Hire a lawyer to do a title search before paying any advance.
                </span>
              </div>
            </div>
          )}

          {/* Description */}
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-foreground">About this Property</h2>
            <p className="text-sm text-foreground/85 whitespace-pre-line leading-relaxed">
              {listing.description}
            </p>
          </div>

          {/* Map */}
          <ListingLocationMap
            isPlot={isPlot}
            locationName={listing.locationName}
            center={[listing.latitude, listing.longitude]}
            polygonCoordinates={m?.boundaryPolygon}
            mappedAreaSqFt={m?.mappedAreaSqFt || m?.areaSqFt}
          />
        </div>

        {/* Right Column: Price, Split Purchase Options, Offers, Seller & Anti-Scam Chat */}
        <div className="space-y-5">
          <Card className="rounded-3xl border-border shadow-sm">
            <CardContent className="p-6 space-y-5">
              <div className="space-y-1">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-3xl font-extrabold text-primary">
                    {formatPrice(displayPrice, !isRent)}
                  </span>
                  {isRent && <span className="text-sm text-muted-foreground">/ month</span>}
                </div>
                {m?.pricePerSqFt && !isRent && (
                  <p className="text-xs font-semibold text-muted-foreground">
                    ₹{m.pricePerSqFt.toLocaleString('en-IN')} / sq.ft
                  </p>
                )}
                {listing.marketEstimateMin && listing.marketEstimateMax ? (
                  <p className="text-xs text-muted-foreground pt-1">
                    Local benchmark:{' '}
                    <strong className="text-foreground">
                      {formatPrice(listing.marketEstimateMin, !isRent)} –{' '}
                      {formatPrice(listing.marketEstimateMax, !isRent)}
                    </strong>
                  </p>
                ) : null}
              </div>

              {/* Purchase Options (if any) */}
              {listing.purchaseOptions.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Purchase Options
                  </span>
                  <div className="space-y-2">
                    {listing.purchaseOptions.map((opt) => {
                      const active = activeOption?.id === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedOptionId(opt.id)}
                          className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? 'border-accent bg-accent/10 text-foreground'
                              : 'border-border bg-background hover:bg-muted/40'
                          }`}
                        >
                          <span>{opt.title}</span>
                          <span className="font-bold">{formatPrice(opt.price, !isRent)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Make Transparent Offer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Number(offerAmount);
                  if (!amt || amt <= 0) return;
                  offerMutation.mutate({
                    amount: amt,
                    purchaseOptionId: activeOption?.id ?? null,
                  });
                }}
                className="space-y-2.5 pt-2 border-t border-border/60"
              >
                <label className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                  <Gavel size={14} className="text-accent" />
                  Make a Transparent Offer (INR)
                </label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder={`Min ${Math.floor(displayPrice * 0.5).toLocaleString('en-IN')}`}
                    value={offerAmount}
                    onChange={(e) => setOfferAmount(e.target.value)}
                    className="rounded-xl text-sm"
                  />
                  <Button
                    type="submit"
                    disabled={offerMutation.isPending}
                    className="rounded-xl bg-accent hover:bg-accent/90 text-white font-bold shrink-0"
                  >
                    {offerMutation.isPending ? 'Sending...' : 'Bid'}
                  </Button>
                </div>
                {offerError && <p className="text-xs text-destructive font-medium">{offerError}</p>}
                {offerSuccess && (
                  <p className="text-xs text-emerald-600 font-medium">{offerSuccess}</p>
                )}
              </form>

              {/* Public Top Offers */}
              {listing.publicOffers && listing.publicOffers.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border/60">
                  <span className="text-xs font-bold text-muted-foreground">
                    {isPlot ? 'Recent Offers' : 'Recent Verified Offers'} ({listing.publicOffers.length})
                  </span>
                  <div className="space-y-1.5">
                    {listing.publicOffers.map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl bg-muted/40"
                      >
                        <span className="flex items-center gap-1.5 font-medium">
                          {o.buyerName}
                          {!isPlot && o.verified && (
                            <CheckCircle2 size={12} className="text-emerald-500" />
                          )}
                        </span>
                        <span className="font-bold text-foreground">
                          {formatPrice(o.amount, !isRent)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Open Masked Chat */}
              <Button
                type="button"
                variant="outline"
                onClick={() => openChatMutation.mutate()}
                disabled={openChatMutation.isPending}
                className="w-full rounded-full font-bold gap-2"
              >
                <MessageSquare size={16} className="text-accent" />
                {openChatMutation.isPending ? 'Opening Chat...' : 'Chat & Schedule Site Visit'}
              </Button>
            </CardContent>
          </Card>

          {/* Seller / Developer Card */}
          {listing.seller && (
            <Card className="rounded-3xl border-border shadow-sm">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-base text-foreground">
                      {listing.seller.storeProfile?.storeName || listing.seller.name}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                      {isPlot ? (
                        listing.seller.userType === 'BUSINESS' ? (
                          <>
                            <Building2 size={13} className="text-accent" />
                            <span>Seller-declared: Developer</span>
                          </>
                        ) : (
                          <>
                            <User size={13} className="text-muted-foreground" />
                            <span>Seller-declared: Owner</span>
                          </>
                        )
                      ) : listing.seller.userType === 'BUSINESS' ? (
                        <>
                          <Building2 size={13} className="text-accent" />
                          <span>Verified Developer</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck size={13} className="text-emerald-600" />
                          <span>Direct Property Owner</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-bold bg-amber-500/10 text-amber-600 px-2.5 py-1 rounded-full">
                    <Star size={12} className="fill-current" />
                    {listing.seller.avgRating.toFixed(1)} ({listing.seller.reviewCount})
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {!isPlot && listing.seller.isPhoneVerified && (
                    <Badge variant="secondary" className="rounded-full">
                      ✓ Phone Verified
                    </Badge>
                  )}
                  {!isPlot && listing.seller.storeProfile?.isGstVerified && (
                    <Badge variant="secondary" className="rounded-full">
                      ✓ GST Registered
                    </Badge>
                  )}
                  {isPlot && (
                    <Badge variant="secondary" className="rounded-full">
                      Seller-declared profile
                    </Badge>
                  )}
                  <Badge variant="secondary" className="rounded-full">
                    Replies in ~{listing.seller.responseTimeMin}m
                  </Badge>
                </div>
              </CardContent>
            </Card>
          )}

          {/* In-App Phone-Masked Anti-Scam Chat Drawer */}
          {chatOpen && conversation && (
            <Card className="rounded-3xl border-accent/40 shadow-md">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <div>
                    <div className="font-bold text-sm">Protected Site-Visit Chat</div>
                    <div className="text-[11px] text-muted-foreground">
                      {conversation.phoneRevealed && conversation.sellerPhone
                        ? `Verified Phone: ${conversation.sellerPhone}`
                        : 'Phone numbers stay masked until pickup/site-visit consent'}
                    </div>
                  </div>
                  {!conversation.phoneRevealed && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => revealPhoneMutation.mutate(conversation.id)}
                      className="rounded-full text-[11px] h-7 gap-1"
                    >
                      <PhoneCall size={12} />
                      Reveal Phone (Dev)
                    </Button>
                  )}
                </div>

                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {(conversation.messages || []).map((msg: any) => (
                    <div key={msg.id} className="space-y-1">
                      <div className="p-2.5 rounded-2xl bg-muted/60 text-xs">
                        <span className="font-bold block text-[11px] text-muted-foreground mb-0.5">
                          {msg.sender?.name || 'User'}
                        </span>
                        <span>{msg.body}</span>
                      </div>
                      {msg.isScamFlagged && msg.scamWarningReason && (
                        <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-[11px] flex items-start gap-2">
                          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                          <span>{msg.scamWarningReason}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {chatError && <p className="text-xs text-destructive">{chatError}</p>}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!messageInput.trim()) return;
                    sendMessageMutation.mutate({
                      convoId: conversation.id,
                      body: messageInput.trim(),
                    });
                  }}
                  className="flex gap-2"
                >
                  <Input
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Ask about title docs or site visit..."
                    className="h-9 rounded-full text-xs"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={sendMessageMutation.isPending}
                    className="h-9 w-9 rounded-full shrink-0"
                  >
                    <Send size={14} />
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
