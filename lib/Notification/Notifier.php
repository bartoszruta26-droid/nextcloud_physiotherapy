<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Notification;
use OCP\Notification\INotifier;
use OCP\Notification\INotification;
use OCP\L10N\IFactory;
use OCP\IURLGenerator;
final class Notifier implements INotifier {
 public function __construct(private IFactory $l10n,private IURLGenerator $urls){}
 public function getID():string{return 'nextcloud_physiotherapy';}
 public function getName():string{return 'Physiotherapy';}
 public function prepare(INotification $notification,string $languageCode):INotification{
  if($notification->getApp()!==$this->getID()||$notification->getSubject()!=='session_recorded')throw new \InvalidArgumentException();
  $l=$this->l10n->get($this->getID(),$languageCode);
  return $notification->setParsedSubject($l->t('A rehabilitation session has been recorded.'))->setLink($this->urls->linkToRouteAbsolute('nextcloud_physiotherapy.page.index'));
 }
}
