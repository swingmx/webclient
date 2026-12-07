import { SettingType } from '../enums'
import { loggedInUserIsAdmin } from '../utils'
import { SettingCategory } from '@/interfaces/settings'
import { useT } from '@/i18n'

import KeySvg from '@/assets/icons/key.svg?raw'
import InfoSvg from '@/assets/icons/info.svg?raw'

const { t } = useT()

export default <SettingCategory>{
    groups: [
        {
            id: 'license',
            show_if: loggedInUserIsAdmin,
            title: t('Settings.About.LicenseTitle'),
            desc: t('Settings.About.LicenseDesc'),
            displayName: t('Settings.About.LicenseDisplayName'),
            icon: KeySvg,
            settings: [
                {
                    type: SettingType.license,
                },
            ],
        },
        {
            id: 'about',
            title: t("Settings.About.Title"),
            icon: InfoSvg,
            settings: [
                {
                    type: SettingType.about,
                },
            ],
        },
    ],
}
