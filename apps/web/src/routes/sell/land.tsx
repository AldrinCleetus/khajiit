import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState, type ChangeEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { createListing, uploadImageDataUrl } from '@/lib/api';
import { PropertyPolygonMap } from '@/components/sell/PropertyPolygonMap';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ImagePlus, Check, MapPin, X } from 'lucide-react';

export const Route = createFileRoute('/sell/land')({
  component: PostLandPage,
});

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function PostLandPage() {
  const navigate = useNavigate();

  const [subcategory, setSubcategory] = useState('Residential Plot');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [plotArea, setPlotArea] = useState('');
  const [plotUnit, setPlotUnit] = useState<'Sq. Ft.' | 'Cent' | 'Acre' | 'Sq. Yard'>('Sq. Ft.');
  const [dimensions, setDimensions] = useState('');
  const [facing, setFacing] = useState('East');
  const [roadWidthFt, setRoadWidthFt] = useState('30');
  const [boundaryWall, setBoundaryWall] = useState(true);
  const [titleStatus, setTitleStatus] = useState('A-Khata');
  const [bankApproved, setBankApproved] = useState(true);
  const [locationName, setLocationName] = useState('Devanahalli, Bengaluru');
  const [polygonCoords, setPolygonCoords] = useState<[number, number][]>([]);
  const [mappedAreaSqFt, setMappedAreaSqFt] = useState(0);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const publishMutation = useMutation({
    mutationFn: () => {
      const centerLat =
        polygonCoords.length > 0
          ? polygonCoords.reduce((sum, p) => sum + p[0], 0) / polygonCoords.length
          : 13.02;
      const centerLng =
        polygonCoords.length > 0
          ? polygonCoords.reduce((sum, p) => sum + p[1], 0) / polygonCoords.length
          : 77.64;

      return createListing({
        category: 'LAND_PLOTS',
        subcategory,
        title,
        description,
        price: Number(price),
        locationName,
        latitude: Number(centerLat.toFixed(6)),
        longitude: Number(centerLng.toFixed(6)),
        images: uploadedImages,
        propertyMeta: {
          priceType: 'SALE',
          plotArea: Number(plotArea) || mappedAreaSqFt || undefined,
          plotUnit,
          dimensions: dimensions || undefined,
          facing,
          roadWidthFt: Number(roadWidthFt) || undefined,
          boundaryWall,
          titleStatus,
          bankApproved,
          boundaryPolygon: polygonCoords.length >= 3 ? polygonCoords : undefined,
          mappedAreaSqFt: mappedAreaSqFt || undefined,
        },
      });
    },
    onSuccess: (created) => {
      navigate({ to: '/listing/$listingId', params: { listingId: created.id } });
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setFormError(null);
    try {
      const urls = await Promise.all(
        files.map(async (file) => {
          const dataUrl = await readFileAsDataUrl(file);
          return uploadImageDataUrl(dataUrl, file.name);
        })
      );
      setUploadedImages((prev) => [...prev, ...urls]);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="container py-8 max-w-4xl mx-auto space-y-6">
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
          <MapPin size={14} /> Land & Plots
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          Post Land or Plot
        </h1>
        <p className="text-sm text-muted-foreground">
          Trace exact plot boundaries on the satellite map so buyers can verify dimensions and frontage.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setFormError(null);
          if (!title.trim() || !price || !locationName.trim()) {
            setFormError('Title, Total Price, and Location are required.');
            return;
          }
          publishMutation.mutate();
        }}
        className="space-y-6"
      >
        {/* 1. Satellite Boundary Map */}
        <Card className="rounded-3xl border-border">
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="land-location">Locality & City</Label>
                <Input
                  id="land-location"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="e.g. Devanahalli, Bengaluru"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="land-subcategory">Plot Type</Label>
                <select
                  id="land-subcategory"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="Residential Plot">Residential Plot</option>
                  <option value="Gated Community Plot">Gated Community Plot</option>
                  <option value="Agricultural / Farmhouse Land">Agricultural / Farmhouse Land</option>
                  <option value="Commercial Plot">Commercial Plot</option>
                </select>
              </div>
            </div>

            <PropertyPolygonMap
              locationName={locationName}
              onCoordinatesChange={(coords, areaSqFt) => {
                setPolygonCoords(coords);
                setMappedAreaSqFt(areaSqFt);
              }}
            />
          </CardContent>
        </Card>

        {/* 2. Plot Specs & Title */}
        <Card className="rounded-3xl border-border">
          <CardContent className="p-6 space-y-4">
            <h2 className="text-lg font-bold">Plot Details & Documentation</h2>

            <div className="space-y-1.5">
              <Label htmlFor="land-title">Listing Title</Label>
              <Input
                id="land-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 2,400 sq.ft East-Facing A-Khata Plot in Devanahalli"
                className="rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="land-price">Total Price (₹)</Label>
                <Input
                  id="land-price"
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="12500000"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="land-area">Plot Area</Label>
                <div className="flex gap-2">
                  <Input
                    id="land-area"
                    type="number"
                    step="any"
                    value={plotArea}
                    onChange={(e) => setPlotArea(e.target.value)}
                    placeholder={mappedAreaSqFt ? String(mappedAreaSqFt) : '2400'}
                    className="rounded-xl"
                  />
                  <select
                    value={plotUnit}
                    onChange={(e) => setPlotUnit(e.target.value as any)}
                    className="h-10 rounded-xl border border-input bg-background px-2.5 text-xs font-semibold"
                  >
                    <option value="Sq. Ft.">Sq. Ft.</option>
                    <option value="Cent">Cent</option>
                    <option value="Acre">Acre</option>
                    <option value="Sq. Yard">Sq. Yard</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="land-dim">Dimensions</Label>
                <Input
                  id="land-dim"
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  placeholder="40 x 60 ft"
                  className="rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="land-facing">Facing</Label>
                <select
                  id="land-facing"
                  value={facing}
                  onChange={(e) => setFacing(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {['East', 'North', 'North-East', 'West', 'South', 'South-East', 'North-West', 'South-West'].map(
                    (f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="land-road">Approach Road Width (ft)</Label>
                <Input
                  id="land-road"
                  type="number"
                  value={roadWidthFt}
                  onChange={(e) => setRoadWidthFt(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="land-title-status">Title / Approval Status</Label>
                <select
                  id="land-title-status"
                  value={titleStatus}
                  onChange={(e) => setTitleStatus(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {['A-Khata', 'Clear Title', 'RERA Approved', 'DTCP Approved', 'B-Khata'].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              <div className="flex items-center gap-2.5">
                <Switch checked={boundaryWall} onCheckedChange={setBoundaryWall} id="wall-switch" />
                <Label htmlFor="wall-switch">Boundary Wall Built</Label>
              </div>
              <div className="flex items-center gap-2.5">
                <Switch checked={bankApproved} onCheckedChange={setBankApproved} id="bank-switch" />
                <Label htmlFor="bank-switch">Bank Loan Approved</Label>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="land-desc">Description</Label>
              <Textarea
                id="land-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe proximity to highways/metro, water/electricity lines, EC status..."
                className="rounded-2xl"
              />
            </div>

            {/* Photos */}
            <div className="space-y-2">
              <Label>Site Photos</Label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-dashed border-border hover:border-accent cursor-pointer text-xs font-semibold">
                  <ImagePlus size={15} />
                  {uploading ? 'Uploading...' : 'Upload Photos'}
                  <input type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
                </label>
                {uploadedImages.map((url) => (
                  <div key={url} className="relative w-20 h-16 rounded-xl overflow-hidden border border-border">
                    <img src={url} alt="Plot upload" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setUploadedImages((prev) => prev.filter((u) => u !== url))}
                      className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-0.5"
                    >
                      <X size={10} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {formError && (
          <div className="p-3 rounded-2xl bg-destructive/10 text-destructive text-sm font-medium">
            {formError}
          </div>
        )}

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={publishMutation.isPending || uploading}
            className="rounded-full bg-accent hover:bg-accent/90 text-white font-bold px-8 gap-2"
          >
            <Check size={16} />
            {publishMutation.isPending ? 'Publishing Plot...' : 'Publish Land Listing'}
          </Button>
        </div>
      </form>
    </div>
  );
}
