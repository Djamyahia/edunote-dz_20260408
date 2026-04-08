import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, LogOut } from 'lucide-react';

interface ImpersonationBannerProps {
  schoolName: string;
  onExit: () => void;
}

export default function ImpersonationBanner({ schoolName, onExit }: ImpersonationBannerProps) {
  const { t } = useTranslation();

  return (
    <div className="bg-gradient-to-r from-orange-500 to-amber-500 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-12">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-white animate-pulse" />
            <div className="text-white">
              <span className="font-semibold">{t('superAdmin.impersonation.banner')}: </span>
              <span className="font-bold">{schoolName}</span>
            </div>
          </div>

          <button
            onClick={onExit}
            className="flex items-center gap-2 px-4 py-1.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white rounded-lg transition-colors font-medium text-sm"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('superAdmin.impersonation.exitMode')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
